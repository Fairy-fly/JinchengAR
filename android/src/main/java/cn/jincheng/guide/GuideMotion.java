package cn.jincheng.guide;

/** Sensor-independent gates and clip timing. Coordinates are in metres; times in ms. */
final class GuideMotion {
    static final long STEP_START=1000,STEP_END=2300;
    static final int ALIGN=0,LEFT=-1,RIGHT=1,HOLD=2,WAIT=3;
    private long since;
    private double baseX,baseZ,baseYaw;
    private boolean locked;

    void reset(){since=0;locked=false;}
    int check(long time,double x,double z,double yaw,double bearingError){
        if(!Double.isFinite(x+z+yaw+bearingError)){reset();return WAIT;}
        if(Math.abs(bearingError)>(locked?23:15)){
            reset();
            return bearingError<0?LEFT:RIGHT;
        }
        if(since==0||Math.hypot(x-baseX,z-baseZ)>.18||
           Math.abs(Direction.delta(yaw,baseYaw))>(locked?17:6)){
            baseX=x;baseZ=z;baseYaw=yaw;since=time;locked=false;
        }
        locked=time-since>=650;
        return locked?ALIGN:HOLD;
    }

    // 1–13 turn, 14–29 walk, 30–41 look back, 42–53 wait.
    static int frame(long elapsed,boolean reduced){
        if(reduced)return 42;
        if(elapsed<STEP_START)return 1+(int)(13*Math.max(0,elapsed)/STEP_START);
        if(elapsed<STEP_END)return 14+(int)(16*(elapsed-STEP_START)/(STEP_END-STEP_START));
        long phase=(elapsed-STEP_END)%6900;
        if(phase<1100)return 30+(int)(12*phase/1100);
        if(phase<2100)return 41;
        if(phase<3200)return 41-(int)(12*(phase-2100)/1100);
        return 42+(int)(12*((phase-3200)%1850)/1850);
    }
    static float progress(long elapsed,boolean reduced){
        if(reduced)return 1;
        float u=Math.max(0,Math.min(1,(float)(elapsed-STEP_START)/(STEP_END-STEP_START)));
        return u*u*(3-2*u);
    }
}
