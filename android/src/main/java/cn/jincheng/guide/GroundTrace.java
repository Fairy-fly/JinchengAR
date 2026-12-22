package cn.jincheng.guide;

/** Horizontal odometry in a continuous, anchor-relative frame. Never filter the
 * camera matrix: doing so makes the ground slide whenever the phone rotates. */
final class GroundTrace {
    private long previous;
    private float offsetX,offsetZ,lastX,lastY,lastZ,lastFloor;
    float originX,originZ,x,z,floor;
    private float lastLead;
    private long leadTime;
    interface Support { boolean contains(float distance); }
    // Stay a few centimetres inside a detected edge. Subdivide only when
    // clipped, so refining the polygon no longer moves the guide in 10 cm jumps.
    float supportedLead(long now,float desired,Support patch){
        if(!Float.isFinite(desired)||desired<=1.65f||desired>4)return 0;
        float lead=desired;
        if(!patch.contains(lead)){
            float outside;
            do{
                outside=lead;
                if(lead<=1.66f)return 0;
                lead=Math.max(1.66f,lead-.10f);
            }while(!patch.contains(lead));
            for(int i=0;i<4;i++){
                float mid=(lead+outside)*.5f;
                if(patch.contains(mid))lead=mid;
                else outside=mid;
            }
            lead=Math.max(1.66f,lead-.035f);
        }
        if(lastLead>0){
            long dt=now-leadTime;
            if(dt<0||dt>300||lastLead-lead>.12f+.002f*dt)return 0;
            // Expansion is gradual. Never smooth a retreat outside the polygon.
            lead=Math.min(lead,lastLead+.00055f*dt);
        }
        if(lead!=desired&&!patch.contains(lead))return 0;
        lastLead=lead;leadTime=now;
        return lead;
    }
    void reset(){
        lastLead=0;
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
