package br.com.ritmo.fitness;

// Estimated steps only when Android has no usable pedometer sensor.
final class StepEstimator {
    private double base;
    private long previous=-1, lastStep=-1, warmup;
    private boolean high;
    void reset(){previous=-1;lastStep=-1;warmup=0;high=false;}
    static int counterDelta(double previous,double current){
        if(!Double.isFinite(previous)||!Double.isFinite(current)||current<previous)return 0;
        return (int)Math.min(200000,current-previous);
    }
    boolean add(double x,double y,double z,long t){
        double magnitude=Math.sqrt(x*x+y*y+z*z);
        if(!Double.isFinite(magnitude)||magnitude>60||t<0)return false;
        if(previous<0||t-previous>1200){reset();previous=t;base=magnitude;return false;}
        long dt=t-previous;if(dt<=0)return false;previous=t;
        base+=(magnitude-base)*(1-Math.exp(-Math.min(dt,250)/450.0));
        double signal=magnitude-base;warmup+=dt;
        if(signal<.3)high=false;
        if(warmup>=300&&!high&&signal>1.2&&signal<18){
            high=true;if(lastStep<0||t-lastStep>=280){lastStep=t;return true;}
        }
        return false;
    }
}
