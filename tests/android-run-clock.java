package br.com.ritmo.fitness;
class RunClockTest {
    static void check(boolean v){if(!v)throw new AssertionError();}
    public static void main(String[] args){
        RunClock c=new RunClock();c.reset(1000);check(c.active(5000)==4000);
        for(int t=5000;t<17000;t+=1000)check(!c.stationary(t));
        check(c.stationary(17000));check(c.active(27000)==16000);
        check(c.resume(27000));check(c.active(28000)==17000);
        c.stationary(30000);check(!c.stationary(45000));check(!c.paused());
        System.out.println("PASS: automatic pause, active time and stale GPS");
    }
}
