package br.com.ritmo.fitness;
class StepEstimatorTest {
    static void require(boolean b,String message){if(!b)throw new AssertionError(message);}
    public static void main(String[] args){
        require(StepEstimator.counterDelta(Double.NaN,1000)==0,"initial count");
        require(StepEstimator.counterDelta(1000,1013)==13,"batch count");
        require(StepEstimator.counterDelta(1000,1)==0,"reset");
        StepEstimator e=new StepEstimator();
        int steps=0;
        for(long t=0;t<4000;t+=20)if(e.add(0,0,9.81,t))steps++;
        require(steps==0,"stationary");
        for(long t=4000;t<9000;t+=20)if(e.add(0,0,9.81+2.6*Math.sin(2*Math.PI*(t-4000)/600),t))steps++;
        require(steps>=7&&steps<=9,"walking: "+steps);
        e.reset();require(!e.add(0,0,13,10000),"reset baseline");
        System.out.println("PASS: step estimation and cumulative counter");
    }
}
