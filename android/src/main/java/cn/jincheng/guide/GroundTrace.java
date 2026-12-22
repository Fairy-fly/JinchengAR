package cn.jincheng.guide;

/** Horizontal odometry in a continuous, anchor-relative frame. Never filter the
 * camera matrix: doing so makes the ground slide whenever the phone rotates. */
final class GroundTrace {
    private long previous;
    private float offsetX,offsetZ,lastX,lastY,lastZ,lastFloor;
    float originX,originZ,x,z,floor;
    void reset(){
        previous=0;
        offsetX=offsetZ=0;
    }
    // A replacement anchor starts a new local transform, not a new walk.
    void rebase(float ax,float ay,float az){
        lastFloor=floor-ay;
        offsetX=originX-ax;
        offsetZ=originZ-az;
    }
    boolean update(long time,float ex,float ey,float ez,float ax,float ay,float az,float planeHeight){
        originX=ax+offsetX;
        originZ=az+offsetZ;
        x=ex-originX;z=ez-originZ;
        float y=ey-ay;
        if(!Float.isFinite(x+y+z+planeHeight)||y<.8f||y>2.2f||Math.abs(planeHeight-ay)>.15f)return false;
        long dt=time-previous;
        float correction=planeHeight-ay;
        if(previous!=0){
            if(dt<0||dt>300||Math.hypot(x-lastX,z-lastZ)>.115+.0036*dt||
                    Math.abs(y-lastY)>.10+.002*dt)return false;
            // Keep a small residual as the same plane is refined, then ease it out.
            float target=correction;
            correction=lastFloor+(target-lastFloor)*(float)(1-Math.exp(-dt/240.));
        }
        floor=ay+correction;
        previous=time;lastX=x;lastY=y;lastZ=z;lastFloor=correction;
        return true;
    }
}
