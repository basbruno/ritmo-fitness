package br.com.ritmo.fitness;

// Monotonic active time with optional automatic pause after reliable stationary GPS fixes.
final class RunClock {
    private long start, excluded, pausedAt=-1, stillSince=-1, lastStill=-1;
    void reset(long now){start=now;excluded=0;pausedAt=-1;stillSince=-1;lastStill=-1;}
    boolean paused(){return pausedAt>=0;}
    void pause(long now){if(!paused())pausedAt=now;}
    boolean resume(long now){uncertain();if(!paused())return false;excluded+=Math.max(0,now-pausedAt);pausedAt=-1;return true;}
    void uncertain(){stillSince=-1;lastStill=-1;}
    boolean stationary(long now){
        if(paused())return false;
        if(lastStill<0||now-lastStill>5000)stillSince=now;
        lastStill=now;
        if(now-stillSince>=12000){pause(now);return true;}
        return false;
    }
    long active(long now){return Math.max(0,(paused()?pausedAt:now)-start-excluded);}
}
