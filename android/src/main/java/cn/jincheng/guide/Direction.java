package cn.jincheng.guide;

/** Degrees clockwise from true north, with differences in [-180,180). */
final class Direction {
    static double wrap(double angle){return (angle%360+360)%360;}
    static double delta(double to,double from){return wrap(to-from+180)-180;}
    static boolean usableFix(long ageMs,float accuracy,double distance){
        return ageMs>=0&&ageMs<=10000&&accuracy>0&&accuracy<=15&&distance>=Math.max(10,accuracy*2)
            &&distance<10000;
    }

    /**
     * Estimate the angle of true north in AR coordinates using a stationary
     * sequence, then leave it fixed while the camera turns. Reject drift or
     * jitter instead of continuously rotating an already anchored overlay.
     */
    static final class North {
        private double offset;
        private long since,latest;
        private int count;
        private boolean locked;
        void reset(){since=latest=0;count=0;locked=false;}
        boolean update(long timestamp,double heading,double cameraYaw){
            double current=wrap(cameraYaw-heading);
            if(latest>0&&timestamp-latest>500)reset();
            if(timestamp==latest)return locked;
            if(count==0||Math.abs(delta(current,offset))>(locked?14:8)){
                reset();offset=current;since=timestamp;
            }
            latest=timestamp;
            count++;
            if(!locked){
                offset=wrap(offset+delta(current,offset)/count);
                locked=count>=5&&timestamp-since>=550;
            }
            return locked;
        }
        double yaw(double bearing){return Math.toRadians(wrap(offset+bearing));}
    }
}
