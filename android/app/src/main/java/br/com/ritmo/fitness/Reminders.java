package br.com.ritmo.fitness;

import android.app.*;
import android.content.*;
import java.time.*;
import java.util.*;

public final class Reminders extends BroadcastReceiver {
    static final String CHANNEL="daily_nutrition", ACTION="br.com.ritmo.fitness.DAILY";
    static final String[] KEYS={"water","food"};
    static SharedPreferences prefs(Context c){ return c.getSharedPreferences("daily",0); }

    static String clean(String times){
        if(times==null||times.length()>100)throw new IllegalArgumentException();
        TreeSet<String> valid=new TreeSet<>();
        if(!times.trim().isEmpty())for(String s:times.split(",",-1)){
            s=s.trim();
            if(!s.matches("([01][0-9]|2[0-3]):[0-5][0-9]"))throw new IllegalArgumentException();
            valid.add(s);
        }
        if(valid.size()>12)throw new IllegalArgumentException();
        return String.join(",",valid);
    }
    static long next(String times,ZonedDateTime now){
        long earliest=Long.MAX_VALUE;
        if(!times.isEmpty())for(String s:times.split(",")){
            LocalTime t=LocalTime.parse(s);
            ZonedDateTime when=now.toLocalDate().atTime(t).atZone(now.getZone());
            if(!when.isAfter(now))when=now.toLocalDate().plusDays(1).atTime(t).atZone(now.getZone());
            earliest=Math.min(earliest,when.toInstant().toEpochMilli());
        }
        return earliest;
    }
    static synchronized void schedule(Context c){
        AlarmManager am=c.getSystemService(AlarmManager.class);
        NotificationManager nm=c.getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel(CHANNEL,"Água e refeições",NotificationManager.IMPORTANCE_DEFAULT));
        for(int n=0;n<2;n++){
            String key=KEYS[n];
            long time=next(prefs(c).getString(key,""),ZonedDateTime.now());
            Intent i=new Intent(c,Reminders.class).setAction(ACTION).putExtra("n",n).putExtra("time",time);
            PendingIntent alarm=PendingIntent.getBroadcast(c,901+n,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
            am.cancel(alarm);
            if(time!=Long.MAX_VALUE)am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,time,alarm);
            else nm.cancel(901+n);
        }
    }
    static boolean allowed(Context c){
        NotificationManager nm=c.getSystemService(NotificationManager.class);
        NotificationChannel ch=nm.getNotificationChannel(CHANNEL);
        return nm.areNotificationsEnabled()&&(ch==null||ch.getImportance()!=NotificationManager.IMPORTANCE_NONE);
    }
    @Override public void onReceive(Context c,Intent i){
        if(ACTION.equals(i.getAction())){
            int n=i.getIntExtra("n",-1);
            long delay=System.currentTimeMillis()-i.getLongExtra("time",0);
            if(n>=0&&n<2&&delay>=0&&delay<3600000&&!prefs(c).getString(KEYS[n],"").isEmpty()&&allowed(c)){
                PendingIntent open=PendingIntent.getActivity(c,901+n,new Intent(c,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP|Intent.FLAG_ACTIVITY_CLEAR_TOP),PendingIntent.FLAG_IMMUTABLE);
                Notification notice=new Notification.Builder(c,CHANNEL).setSmallIcon(R.drawable.ic_ritmo)
                    .setContentTitle(n==0?"Hora de beber água":"Hora da refeição")
                    .setContentText(n==0?"Faça uma pausa e registre sua água no Ritmo.":"Confira o cardápio e registre sua refeição.")
                    .setContentIntent(open).setAutoCancel(true).setTimeoutAfter(3600000).build();
                try{c.getSystemService(NotificationManager.class).notify(901+n,notice);}catch(SecurityException ignored){}
            }
        }
        schedule(c);
    }
}
