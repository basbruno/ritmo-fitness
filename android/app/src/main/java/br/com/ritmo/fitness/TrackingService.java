package br.com.ritmo.fitness;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.hardware.*;
import android.location.*;
import android.os.*;
import android.speech.tts.TextToSpeech;
import org.json.*;
import java.text.SimpleDateFormat;
import java.util.*;

public final class TrackingService extends Service implements SensorEventListener, LocationListener {
    static final String START="start", PAUSE="pause", FINISH="finish";
    static final String CHANNEL="ritmo_tracking";
    static volatile boolean live=false, launching=false;
    static volatile String error="";
    private static final Object LOCK=new Object();
    private final Handler handler=new Handler(Looper.getMainLooper());
    private SensorManager sensors;
    private LocationManager locations;
    private PowerManager.WakeLock wake;
    private Location last;
    private long started, lastElapsed;
    private double baseline=Double.NaN;
    private Sensor activeStep;
    private final StepEstimator estimator=new StepEstimator();
    private int steps;
    private boolean stepSeen,gpsSeen, gpsOn, stepOn;
    private double meters;
    private long elapsedBefore;
    private String stepSource="unavailable";
    private JSONArray splits=new JSONArray(),route=new JSONArray();
    private boolean segmentBreak=true,autoPauseEnabled,voiceEnabled,voiceReady;
    private final RunClock runClock=new RunClock();
    private TextToSpeech speech;
    private double speedMps=0;
    private long lastGpsAt=0;
    private JSONObject data;
    private final Runnable tick=new Runnable(){public void run(){
        if(!live)return;
        if(runClock.paused()&&SystemClock.elapsedRealtime()-lastGpsAt>12000)movement(SystemClock.elapsedRealtime());
        if(elapsed()>=86400000L||SystemClock.elapsedRealtime()-started>=86400000L){stopTracking("finished");return;}
        checkpoint("running"); notifyProgress(); handler.postDelayed(this,5000);
    }};
    static boolean permitted(Context c,String p){return c.checkSelfPermission(p)==PackageManager.PERMISSION_GRANTED;}
    static boolean locationAllowed(Context c){return permitted(c,Manifest.permission.ACCESS_FINE_LOCATION);}
    static boolean stepAllowed(Context c){return Build.VERSION.SDK_INT<29||permitted(c,Manifest.permission.ACTIVITY_RECOGNITION);}
    static String day(){return new SimpleDateFormat("yyyy-MM-dd",Locale.US).format(new Date());}
    static JSONObject read(Context c){
        synchronized(LOCK){
            try{return new JSONObject(c.getSharedPreferences("ritmo_track",MODE_PRIVATE).getString("draft","{}"));}
            catch(JSONException ex){return new JSONObject();}
        }
    }
    static void write(Context c,JSONObject value){
        synchronized(LOCK){c.getSharedPreferences("ritmo_track",MODE_PRIVATE).edit().putString("draft",value.toString()).commit();}
    }
    static void put(JSONObject d,String k,Object v){try{d.put(k,v);}catch(JSONException ex){throw new IllegalArgumentException(ex);}}
    static JSONObject snapshot(Context c,String owner){
        JSONObject d=read(c);
        if(launching){JSONObject p=new JSONObject();put(p,"phase","starting");return p;}
        if(d.optString("phase").equals("running")&&!live&&!launching){
            put(d,"phase","paused");put(d,"notice","Atividade interrompida pelo sistema. Confira os dados e retome se desejar.");write(c,d);
        }
        if(d.has("owner")&&!owner.equals(d.optString("owner"))){
            JSONObject blocked=new JSONObject();put(blocked,"phase","another");return blocked;
        }
        if(d.length()==0)put(d,"phase","idle");
        if(!error.isEmpty())put(d,"error",error);
        if(live&&"running".equals(d.optString("phase"))&&!d.optBoolean("autoPaused")){
            long at=d.optLong("checkpointRealtime",-1);
            if(at>=0)put(d,"elapsedMs",Math.min(86400000L,d.optLong("elapsedMs")+Math.max(0L,SystemClock.elapsedRealtime()-at)));
        }
        d.remove("owner");return d;
    }
    @Override public void onCreate(){
        super.onCreate();
        NotificationChannel ch=new NotificationChannel(CHANNEL,"Atividades do Ritmo",NotificationManager.IMPORTANCE_LOW);
        ch.setDescription("Mostra a corrida ou caminhada em andamento e permite encerrar.");
        ch.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);
        getSystemService(NotificationManager.class).createNotificationChannel(ch);
        sensors=getSystemService(SensorManager.class);locations=getSystemService(LocationManager.class);
    }
    @Override public int onStartCommand(Intent intent,int flags,int startId){
        boolean recovering=intent==null;
        JSONObject previous=recovering?read(this):null;
        if(recovering&&!"running".equals(previous.optString("phase"))){launching=false;stopSelf();return START_NOT_STICKY;}
        String action=recovering?START:intent.getAction();
        if(PAUSE.equals(action)||FINISH.equals(action)){if(live)stopTracking(FINISH.equals(action)?"finished":"paused");else stopSelf();return START_NOT_STICKY;}
        if(!START.equals(action)||live){launching=false;return live?START_STICKY:START_NOT_STICKY;}
        String owner=recovering?previous.optString("owner",null):intent.getStringExtra("owner"),kind=recovering?previous.optString("kind"):intent.getStringExtra("kind");
        data=read(this);
        if(owner==null||(!data.optString("owner",owner).equals(owner))||"finished".equals(data.optString("phase"))){launching=false;stopSelf();return START_NOT_STICKY;}
        gpsOn=locationAllowed(this)&&locations!=null&&locations.isProviderEnabled(LocationManager.GPS_PROVIDER);
        List<Sensor> candidates=stepCandidates();
        stepOn=!candidates.isEmpty();
        if(!gpsOn&&!stepOn){error="GPS desligado/sem permissão e sensor de passos indisponível.";if(recovering){put(data,"phase","paused");write(this,data);}launching=false;stopSelf();return START_NOT_STICKY;}
        if(!data.has("id")){
            data=new JSONObject();put(data,"owner",owner);put(data,"id","android-"+UUID.randomUUID());put(data,"kind",kind==null?"Corrida leve":kind);
            put(data,"date",day());put(data,"created",System.currentTimeMillis());
            put(data,"autoPauseEnabled",intent!=null&&intent.getBooleanExtra("autoPause",false));
            put(data,"voiceEnabled",intent!=null&&intent.getBooleanExtra("voice",false));
        }
        elapsedBefore=data.optLong("elapsedMs",0);meters=data.optDouble("meters",0);steps=data.optInt("steps",0);
        gpsSeen=data.optBoolean("gpsSeen");stepSeen=data.optBoolean("stepSeen");stepSource=data.optString("stepSource","unavailable");
        splits=data.optJSONArray("splits");if(splits==null)splits=new JSONArray();
        route=data.optJSONArray("route");if(route==null)route=new JSONArray();segmentBreak=true;
        autoPauseEnabled=data.optBoolean("autoPauseEnabled");voiceEnabled=data.optBoolean("voiceEnabled");
        speedMps=0;lastGpsAt=0;
        started=SystemClock.elapsedRealtime();baseline=Double.NaN;last=null;lastElapsed=elapsedBefore;error="";
        final boolean sameBoot=recovering&&bootCount()>=0&&bootCount()==data.optInt("bootCount",-1);
        long persistedAt=data.optLong("checkpointRealtime",-1);
        double savedCounter=sameBoot&&"counter".equals(data.optString("activeStepSource"))?data.optDouble("counterBaseline",Double.NaN):Double.NaN;
        if(sameBoot&&!data.optBoolean("autoPaused")&&persistedAt>=0&&persistedAt<=started)elapsedBefore=Math.min(86400000L,elapsedBefore+started-persistedAt);
        estimator.reset();runClock.reset(started);
        if(sameBoot&&data.optBoolean("autoPaused")&&autoPauseEnabled){runClock.pause(started);lastGpsAt=started;}
        try{
            int types=(gpsOn?ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION:0)|(stepOn&&Build.VERSION.SDK_INT>=34?ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH:0);
            if(Build.VERSION.SDK_INT>=34){
                try{startForeground(88,notification(),types);}
                catch(SecurityException ex){
                    if(!stepOn||!gpsOn)throw ex;
                    // A restarted service may no longer have while-in-use GPS access.
                    gpsOn=false;startForeground(88,notification(),ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH);
                }
            }
            else if(Build.VERSION.SDK_INT>=29)startForeground(88,notification(),gpsOn?ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION:0);
            else startForeground(88,notification());
            live=true;launching=false;
            if(gpsOn)try{locations.requestLocationUpdates(LocationManager.GPS_PROVIDER,1000,0,this,Looper.getMainLooper());}catch(RuntimeException e){gpsOn=false;}
            stepOn=registerStep(candidates,savedCounter);
            if(voiceEnabled)startSpeech();
            checkpoint("running");
            if(!gpsOn&&!stepOn){error="Nenhum sensor disponível.";stopTracking("paused");return START_NOT_STICKY;}
            PowerManager pm=getSystemService(PowerManager.class);
            wake=pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"Ritmo:atividade");wake.acquire(24*60*60*1000L+60000L);
            handler.postDelayed(tick,5000);
        }catch(Exception ex){error="Não foi possível iniciar o monitor. Confira permissões e GPS.";if(live)stopTracking("paused");else{if(recovering){put(data,"phase","paused");write(this,data);}launching=false;stopSelf();}}
        return live?START_STICKY:START_NOT_STICKY;
    }
    private int bootCount(){
        return android.provider.Settings.Global.getInt(getContentResolver(),android.provider.Settings.Global.BOOT_COUNT,-1);
    }
    private List<Sensor> stepCandidates(){
        List<Sensor> list=new ArrayList<>();
        if(!stepAllowed(this)||sensors==null)return list;
        // The cumulative counter is more accurate and tolerates batched delivery.
        for(int type:new int[]{Sensor.TYPE_STEP_COUNTER,Sensor.TYPE_STEP_DETECTOR,Sensor.TYPE_ACCELEROMETER}){
            for(boolean wakeUp:new boolean[]{true,false}){
                Sensor sensor=sensors.getDefaultSensor(type,wakeUp);
                if(sensor!=null&&!list.contains(sensor))list.add(sensor);
            }
        }
        return list;
    }
    private boolean registerStep(List<Sensor> candidates,double savedCounter){
        for(Sensor candidate:candidates)try{
            int delay=candidate.getType()==Sensor.TYPE_ACCELEROMETER?SensorManager.SENSOR_DELAY_GAME:SensorManager.SENSOR_DELAY_NORMAL;
            if(!sensors.registerListener(this,candidate,delay,0,handler))continue;
            activeStep=candidate;
            String next=candidate.getType()==Sensor.TYPE_STEP_COUNTER?"counter":candidate.getType()==Sensor.TYPE_STEP_DETECTOR?"detector":"estimated";
            // Once a session uses estimation, keep its history provenance conservative.
            if(!"estimated".equals(stepSource)||steps==0)stepSource=next;
            baseline=candidate.getType()==Sensor.TYPE_STEP_COUNTER?savedCounter:Double.NaN;
            return true;
        }catch(RuntimeException ignored){}
        activeStep=null;return false;
    }
    @Override public void onTaskRemoved(Intent rootIntent){if(live)checkpoint("running");super.onTaskRemoved(rootIntent);}
    private long elapsed(){return Math.min(86400000L,elapsedBefore+runClock.active(SystemClock.elapsedRealtime()));}
    private void startSpeech(){
        try{speech=new TextToSpeech(this,status->{
            if(status==TextToSpeech.SUCCESS&&speech!=null&&live){
                int result=speech.setLanguage(new Locale("pt","BR"));
                voiceReady=result!=TextToSpeech.LANG_MISSING_DATA&&result!=TextToSpeech.LANG_NOT_SUPPORTED;
            }
        });}catch(RuntimeException ex){voiceReady=false;}
    }
    private void announce(int km,double seconds){
        if(!voiceEnabled||!voiceReady||speech==null)return;
        int sec=(int)Math.round(seconds);
        String words=km+" quilômetro"+(km==1?"":"s")+". Último quilômetro em "+sec/60+" minutos e "+sec%60+" segundos.";
        speech.speak(words,TextToSpeech.QUEUE_FLUSH,null,"ritmo-km-"+km);
    }
    private void addRoute(Location loc){
        // Bound the local draft size. Keep the newest point and segment boundaries.
        if(route.length()>=900){
            JSONArray small=new JSONArray();
            for(int i=0;i<route.length();i++){
                JSONArray pt=route.optJSONArray(i);
                if(pt!=null&&(i%2==0||i==route.length()-1||pt.optInt(2)==1||(i+1<route.length()&&route.optJSONArray(i+1)!=null&&route.optJSONArray(i+1).optInt(2)==1)))small.put(pt);
            }
            if(small.length()>=900){
                small=new JSONArray();
                for(int i=0;i<route.length();i+=2){
                    JSONArray pt=route.optJSONArray(i);
                    if(pt!=null){try{if(i>0&&route.optJSONArray(i-1)!=null&&route.optJSONArray(i-1).optInt(2)==1)pt.put(2,1);}catch(JSONException ignored){}small.put(pt);}
                }
                JSONArray end=route.optJSONArray(route.length()-1);if(end!=null&&(route.length()%2==0))small.put(end);
            }
            route=small;
        }
        JSONArray point=new JSONArray();
        try{point.put(Math.round(loc.getLatitude()*100000d)/100000d);point.put(Math.round(loc.getLongitude()*100000d)/100000d);point.put(segmentBreak?1:0);route.put(point);segmentBreak=false;}catch(JSONException ignored){}
    }
    private void movement(long now){if(runClock.resume(now)){segmentBreak=true;last=null;}}
    private void countSteps(int count){
        if(count>0){movement(SystemClock.elapsedRealtime());steps=Math.min(200000,steps+count);}
    }
    private void checkpoint(String phase){
        if(data==null)return;
        put(data,"phase",phase);put(data,"elapsedMs",elapsed());put(data,"meters",meters);put(data,"steps",steps);
        put(data,"stepSeen",stepSeen);put(data,"gpsSeen",gpsSeen);put(data,"stepSource",stepSource);
        put(data,"gpsOn",gpsOn);put(data,"stepOn",stepOn);put(data,"splits",splits);
        put(data,"route",route);put(data,"autoPaused",runClock.paused());put(data,"voiceReady",voiceReady);
        put(data,"speedMps",SystemClock.elapsedRealtime()-lastGpsAt<=12000?speedMps:0);
        put(data,"bootCount",bootCount());put(data,"checkpointRealtime",SystemClock.elapsedRealtime());
        if(Double.isFinite(baseline))put(data,"counterBaseline",baseline);else data.remove("counterBaseline");
        put(data,"activeStepSource",activeStep==null?"unavailable":activeStep.getType()==Sensor.TYPE_STEP_COUNTER?"counter":activeStep.getType()==Sensor.TYPE_STEP_DETECTOR?"detector":"estimated");
        data.remove("notice");write(this,data);
    }
    private Notification notification(){
        Intent open=new Intent(this,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP|Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent content=PendingIntent.getActivity(this,10,open,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        PendingIntent end=PendingIntent.getService(this,11,new Intent(this,TrackingService.class).setAction(FINISH),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        String summary=String.format(new Locale("pt","BR"),"%.2f km • %s passos • %02d:%02d",meters/1000,stepSeen?String.valueOf(steps):"—",elapsed()/60000,elapsed()/1000%60);
        return new Notification.Builder(this,CHANNEL).setSmallIcon(R.drawable.ic_track).setContentTitle(runClock.paused()?"Ritmo · pausa automática":"Ritmo · atividade em andamento")
            .setContentText(summary).setContentIntent(content).setOngoing(true).setOnlyAlertOnce(true).setVisibility(Notification.VISIBILITY_PRIVATE)
            .setCategory(Notification.CATEGORY_SERVICE).addAction(new Notification.Action.Builder(R.drawable.ic_track,"Finalizar",end).build()).build();
    }
    private void notifyProgress(){getSystemService(NotificationManager.class).notify(88,notification());}
    private void stopTracking(String phase){
        handler.removeCallbacks(tick);
        if(sensors!=null)sensors.unregisterListener(this);
        if(locations!=null)try{locations.removeUpdates(this);}catch(RuntimeException ignored){}
        if(wake!=null&&wake.isHeld())wake.release();
        if(speech!=null){speech.stop();speech.shutdown();speech=null;voiceReady=false;}
        if(live)checkpoint(phase);live=false;launching=false;last=null;activeStep=null;
        stopForeground(STOP_FOREGROUND_REMOVE);stopSelf();
    }
    @Override public void onDestroy(){if(live)stopTracking("paused");super.onDestroy();}
    @Override public IBinder onBind(Intent intent){return null;}
    @Override public void onSensorChanged(SensorEvent event){
        if(!live||event.sensor!=activeStep||event.values.length==0||!Float.isFinite(event.values[0]))return;
        if(event.sensor.getType()==Sensor.TYPE_STEP_DETECTOR){stepSeen=true;countSteps(1);}
        else if(event.sensor.getType()==Sensor.TYPE_STEP_COUNTER){
            double value=event.values[0];
            if(Double.isNaN(baseline)||value<baseline){baseline=value;stepSeen=true;return;}
            int delta=StepEstimator.counterDelta(baseline,value);baseline=value;countSteps(delta);stepSeen=true;
        }else if(event.sensor.getType()==Sensor.TYPE_ACCELEROMETER&&event.values.length>=3){
            double x=event.values[0],y=event.values[1],z=event.values[2];
            if(!Double.isFinite(x)||!Double.isFinite(y)||!Double.isFinite(z))return;
            stepSeen=true;if(estimator.add(x,y,z,event.timestamp/1000000L))countSteps(1);
        }
    }
    @Override public void onAccuracyChanged(Sensor sensor,int accuracy){}
    @Override public void onLocationChanged(Location loc){
        if(!live||!gpsOn||!loc.hasAccuracy()||loc.getAccuracy()>35||loc.getAccuracy()<0)return;
        long age=SystemClock.elapsedRealtimeNanos()-loc.getElapsedRealtimeNanos();
        if(age<0||age>12_000_000_000L)return;
        gpsSeen=true;
        long now=SystemClock.elapsedRealtime();lastGpsAt=now;
        if(loc.hasSpeed()&&(!loc.hasSpeedAccuracy()||loc.getSpeedAccuracyMetersPerSecond()<=1.5f)){
            speedMps=Math.max(0,loc.getSpeed());
            if(speedMps>=0.8)movement(now);
            else if(autoPauseEnabled&&speedMps<=0.4&&runClock.stationary(now)){
                last=null;segmentBreak=true;checkpoint("running");
            }else if(speedMps>0.4)runClock.uncertain();
        }else{runClock.uncertain();if(runClock.paused())movement(now);}
        if(runClock.paused())return;
        long t=elapsed();
        if(last==null){last=loc;lastElapsed=t;addRoute(loc);return;}
        double dt=(loc.getElapsedRealtimeNanos()-last.getElapsedRealtimeNanos())/1e9;
        if(dt<=0)return;
        if(dt>45){last=loc;lastElapsed=t;segmentBreak=true;addRoute(loc);return;}
        double dist=last.distanceTo(loc);
        if(!Double.isFinite(dist)||dist/dt>12)return;
        double noise=Math.max(4,Math.min(15,(loc.getAccuracy()+last.getAccuracy())*.45));
        if(dist<noise)return;
        movement(now);
        if(!loc.hasSpeed())speedMps=dist/dt;
        double prev=meters;meters=Math.min(200000,meters+dist);addRoute(loc);
        for(int m=(int)(prev/1000)+1;m<=(int)(meters/1000);m++){
            double crossing=(lastElapsed+(t-lastElapsed)*Math.max(0,Math.min(1,(m*1000-prev)/dist)))/1000.0;
            double total=0;for(int i=0;i<splits.length();i++)total+=splits.optDouble(i,0);
            if(splits.length()==m-1&&crossing>total)try{double split=Math.round((crossing-total)*10)/10.0;splits.put(split);announce(m,split);}catch(JSONException ignored){}
        }
        last=loc;lastElapsed=t;
    }
    @Override public void onProviderDisabled(String provider){last=null;segmentBreak=true;runClock.uncertain();movement(SystemClock.elapsedRealtime());}
    @Override public void onProviderEnabled(String provider){last=null;}
    @Override public void onStatusChanged(String provider,int status,Bundle extras){}
}
