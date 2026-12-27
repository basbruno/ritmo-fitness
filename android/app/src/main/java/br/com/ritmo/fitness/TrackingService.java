package br.com.ritmo.fitness;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.hardware.*;
import android.location.*;
import android.os.*;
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
    private float baseline=Float.NaN;
    private int steps;
    private boolean stepSeen,gpsSeen, gpsOn, stepOn;
    private double meters;
    private long elapsedBefore;
    private String stepSource="unavailable";
    private JSONArray splits=new JSONArray();
    private JSONObject data;
    private final Runnable tick=new Runnable(){public void run(){
        if(!live)return;
        if(elapsed()>=86400000L){stopTracking("finished");return;}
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
        if(intent==null){launching=false;stopSelf();return START_NOT_STICKY;}
        String action=intent.getAction();
        if(PAUSE.equals(action)||FINISH.equals(action)){if(live)stopTracking(FINISH.equals(action)?"finished":"paused");else stopSelf();return START_NOT_STICKY;}
        if(!START.equals(action)||live){launching=false;return START_NOT_STICKY;}
        String owner=intent.getStringExtra("owner"),kind=intent.getStringExtra("kind");
        data=read(this);
        if(owner==null||(!data.optString("owner",owner).equals(owner))||"finished".equals(data.optString("phase"))){launching=false;stopSelf();return START_NOT_STICKY;}
        gpsOn=locationAllowed(this)&&locations!=null&&locations.isProviderEnabled(LocationManager.GPS_PROVIDER);
        Sensor step=null;
        if(stepAllowed(this)&&sensors!=null){
            step=sensors.getDefaultSensor(Sensor.TYPE_STEP_DETECTOR,true);
            if(step==null)step=sensors.getDefaultSensor(Sensor.TYPE_STEP_DETECTOR);
            if(step==null)step=sensors.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
        }
        stepOn=step!=null;
        if(!gpsOn&&!stepOn){error="GPS desligado/sem permissão e sensor de passos indisponível.";launching=false;stopSelf();return START_NOT_STICKY;}
        if(!data.has("id")){
            data=new JSONObject();put(data,"owner",owner);put(data,"id","android-"+UUID.randomUUID());put(data,"kind",kind==null?"Corrida leve":kind);
            put(data,"date",day());put(data,"created",System.currentTimeMillis());
        }
        elapsedBefore=data.optLong("elapsedMs",0);meters=data.optDouble("meters",0);steps=data.optInt("steps",0);
        gpsSeen=data.optBoolean("gpsSeen");stepSeen=data.optBoolean("stepSeen");stepSource=data.optString("stepSource","unavailable");
        splits=data.optJSONArray("splits");if(splits==null)splits=new JSONArray();
        started=SystemClock.elapsedRealtime();baseline=Float.NaN;last=null;lastElapsed=elapsedBefore;error="";
        try{
            int types=(gpsOn?ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION:0)|(stepOn&&Build.VERSION.SDK_INT>=34?ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH:0);
            if(Build.VERSION.SDK_INT>=34)startForeground(88,notification(),types);
            else if(Build.VERSION.SDK_INT>=29&&gpsOn)startForeground(88,notification(),ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
            else startForeground(88,notification());
            live=true;launching=false;checkpoint("running");
            if(gpsOn)locations.requestLocationUpdates(LocationManager.GPS_PROVIDER,1000,2,this,Looper.getMainLooper());
            if(stepOn){
                stepOn=sensors.registerListener(this,step,SensorManager.SENSOR_DELAY_NORMAL);
                if(stepOn)stepSource=step.getType()==Sensor.TYPE_STEP_DETECTOR?"detector":"counter";
            }
            if(!gpsOn&&!stepOn){error="Nenhum sensor disponível.";stopTracking("paused");return START_NOT_STICKY;}
            PowerManager pm=getSystemService(PowerManager.class);
            wake=pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"Ritmo:atividade");wake.acquire(6*60*60*1000L);
            handler.postDelayed(tick,5000);
        }catch(Exception ex){error="Não foi possível iniciar o monitor. Confira permissões e GPS.";if(live)stopTracking("paused");else{launching=false;stopSelf();}}
        return START_NOT_STICKY;
    }
    private long elapsed(){return Math.min(86400000L,elapsedBefore+Math.max(0L,SystemClock.elapsedRealtime()-started));}
    private void checkpoint(String phase){
        if(data==null)return;
        put(data,"phase",phase);put(data,"elapsedMs",elapsed());put(data,"meters",meters);put(data,"steps",steps);
        put(data,"stepSeen",stepSeen);put(data,"gpsSeen",gpsSeen);put(data,"stepSource",stepSource);
        put(data,"gpsOn",gpsOn);put(data,"stepOn",stepOn);put(data,"splits",splits);
        data.remove("notice");write(this,data);
    }
    private Notification notification(){
        Intent open=new Intent(this,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP|Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent content=PendingIntent.getActivity(this,10,open,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        PendingIntent end=PendingIntent.getService(this,11,new Intent(this,TrackingService.class).setAction(FINISH),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        String summary=String.format(new Locale("pt","BR"),"%.2f km • %s passos • %02d:%02d",meters/1000,stepSeen?String.valueOf(steps):"—",elapsed()/60000,elapsed()/1000%60);
        return new Notification.Builder(this,CHANNEL).setSmallIcon(R.drawable.ic_track).setContentTitle("Ritmo · atividade em andamento")
            .setContentText(summary).setContentIntent(content).setOngoing(true).setOnlyAlertOnce(true).setVisibility(Notification.VISIBILITY_PRIVATE)
            .setCategory(Notification.CATEGORY_SERVICE).addAction(new Notification.Action.Builder(R.drawable.ic_track,"Finalizar",end).build()).build();
    }
    private void notifyProgress(){getSystemService(NotificationManager.class).notify(88,notification());}
    private void stopTracking(String phase){
        handler.removeCallbacks(tick);
        if(sensors!=null)sensors.unregisterListener(this);
        if(locations!=null)locations.removeUpdates(this);
        if(wake!=null&&wake.isHeld())wake.release();
        if(live)checkpoint(phase);live=false;launching=false;last=null;
        stopForeground(STOP_FOREGROUND_REMOVE);stopSelf();
    }
    @Override public void onDestroy(){if(live)stopTracking("paused");super.onDestroy();}
    @Override public IBinder onBind(Intent intent){return null;}
    @Override public void onSensorChanged(SensorEvent event){
        if(!live||event.values.length==0||!Float.isFinite(event.values[0]))return;
        if(event.sensor.getType()==Sensor.TYPE_STEP_DETECTOR){stepSeen=true;steps=Math.min(200000,steps+1);}
        else if(event.sensor.getType()==Sensor.TYPE_STEP_COUNTER){
            float value=event.values[0];
            if(Float.isNaN(baseline)||value<baseline){baseline=value;stepSeen=true;return;}
            int delta=(int)(value-baseline);baseline=value;steps=Math.min(200000,steps+Math.max(0,delta));stepSeen=true;
        }
    }
    @Override public void onAccuracyChanged(Sensor sensor,int accuracy){}
    @Override public void onLocationChanged(Location loc){
        if(!live||!gpsOn||!loc.hasAccuracy()||loc.getAccuracy()>35||loc.getAccuracy()<0)return;
        long age=SystemClock.elapsedRealtimeNanos()-loc.getElapsedRealtimeNanos();
        if(age<0||age>12_000_000_000L)return;
        gpsSeen=true;long t=elapsed();
        if(last==null){last=loc;lastElapsed=t;return;}
        double dt=(loc.getElapsedRealtimeNanos()-last.getElapsedRealtimeNanos())/1e9;
        if(dt<=0)return;
        if(dt>45){last=loc;lastElapsed=t;return;}
        double dist=last.distanceTo(loc);
        if(!Double.isFinite(dist)||dist/dt>12)return;
        double noise=Math.max(4,Math.min(15,(loc.getAccuracy()+last.getAccuracy())*.45));
        if(dist<noise)return;
        double prev=meters;meters=Math.min(200000,meters+dist);
        for(int m=(int)(prev/1000)+1;m<=(int)(meters/1000);m++){
            double crossing=(lastElapsed+(t-lastElapsed)*Math.max(0,Math.min(1,(m*1000-prev)/dist)))/1000.0;
            double total=0;for(int i=0;i<splits.length();i++)total+=splits.optDouble(i,0);
            if(splits.length()==m-1&&crossing>total)try{splits.put(Math.round((crossing-total)*10)/10.0);}catch(JSONException ignored){}
        }
        last=loc;lastElapsed=t;
    }
    @Override public void onProviderDisabled(String provider){last=null;}
    @Override public void onProviderEnabled(String provider){last=null;}
    @Override public void onStatusChanged(String provider,int status,Bundle extras){}
}
