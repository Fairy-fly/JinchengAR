package cn.jincheng.guide;

/** Degrees clockwise from true north, with differences in [-180,180). */
final class Direction {
    static double wrap(double angle){return (angle%360+360)%360;}
    static double delta(double to,double from){return wrap(to-from+180)-180;}
    static boolean usableFix(long ageMs,float accuracy,double distance){
        return ageMs>=0&&ageMs<=10000&&accuracy>0&&accuracy<=15&&distance>=Math.max(10,accuracy*2)
            &&distance<10000;
    }

    /** Never advance into another instruction, a crossing or a turn on a stale route. */
    static final class Leg {
        static final int GOOD=0,WEAK=1,END=2;
        private final double[] east,north,at,angles;
        private final double lat0,lng0,scale,limit,start;
        private double progress;
        private long last;
        double bearing,remaining;
        int turn;
        Leg(double[] lat,double[] lng,double initial,double end,double heading,double distance){
            int n=lat.length;
            if(n<2||n>2500||lng.length!=n||!Double.isFinite(initial+end+heading+distance)||
                initial<0||end<=initial||distance<=0)throw new IllegalArgumentException();
            east=new double[n];north=new double[n];at=new double[n];angles=new double[n];
            lat0=lat[0];lng0=lng[0];scale=111195*Math.cos(Math.toRadians(lat0));
            progress=start=initial;
            bearing=heading;
            double stop=Math.min(end,initial+distance);
            boolean haveCourse=false;
            double routeHeading=heading;
            for(int i=0;i<n;i++){
                if(!Double.isFinite(lat[i]+lng[i])||Math.abs(lat[i])>=90||Math.abs(lng[i])>180)
                    throw new IllegalArgumentException();
                east[i]=(lng[i]-lng0)*scale;
                north[i]=(lat[i]-lat0)*111195;
                if(i==0)continue;
                // Match web/geo.js segment lengths and bearings. The fixed
                // projection above is only for local position matching.
                double x=(lng[i]-lng[i-1])*111195*Math.cos((lat[i]+lat[i-1])*Math.PI/360);
                double y=(lat[i]-lat[i-1])*111195,d=Math.hypot(x,y);
                if(d>91)throw new IllegalArgumentException();
                at[i]=at[i-1]+(d<.05?0:d);
                angles[i]=wrap(Math.toDegrees(Math.atan2(x,y)));
                // The distance passed by Intent is a float (sub-mm rounding).
                // Never replace the first turn with a later bend, or look
                // past a verified step boundary into a different instruction.
                if(turn!=0||d<.05||at[i]<=start+1e-7||at[i-1]>end+1e-7||
                   at[i-1]>initial+distance+.001)continue;
                if(!haveCourse){
                    if(Math.abs(delta(angles[i],heading))>=35)throw new IllegalArgumentException();
                    routeHeading=angles[i];
                    haveCourse=true;
                    continue;
                }
                double bend=delta(angles[i],routeHeading);
                if(Math.abs(bend)>=35){
                    stop=Math.min(stop,at[i-1]);
                    turn=Math.abs(bend)>145?2:bend<0?-1:1;
                }
            }
            limit=Math.min(at[n-1],stop);
            remaining=limit-progress;
            if(remaining<4||at[n-1]>7100)throw new IllegalArgumentException();
        }
        int update(double lat,double lng,float accuracy,long t){
            if(!(accuracy>0&&accuracy<=10)||t<=last||!Double.isFinite(lat+lng))return WEAK;
            double x=(lng-lng0)*scale,y=(lat-lat0)*111195;
            double best=Double.POSITIVE_INFINITY,match=0,angle=0;
            for(int i=1;i<at.length;i++){
                double d=at[i]-at[i-1];
                if(d<.05)continue;
                double dx=x-east[i-1],dy=y-north[i-1],sx=east[i]-east[i-1],sy=north[i]-north[i-1];
                double f=Math.max(0,Math.min(1,(dx*sx+dy*sy)/(sx*sx+sy*sy)));
                double cross=Math.hypot(dx-f*sx,dy-f*sy),s=at[i-1]+d*f;
                if(cross<best){best=cross;match=s;angle=angles[i];}
            }
            double tolerance=Math.max(5,accuracy);
            if(best>Math.min(7,tolerance)||match<start-tolerance||
                Math.abs(match-progress)>tolerance+(last==0?4:3*(t-last)/1000.0))return WEAK;
            // Parallel paths and self-intersections are ambiguous even with a good fix.
            for(int i=1;i<at.length;i++){
                double d=at[i]-at[i-1];
                if(d<.05)continue;
                double dx=x-east[i-1],dy=y-north[i-1],sx=east[i]-east[i-1],sy=north[i]-north[i-1];
                double f=Math.max(0,Math.min(1,(dx*sx+dy*sy)/(sx*sx+sy*sy)));
                if(Math.abs(at[i-1]+d*f-match)>20&&Math.hypot(dx-f*sx,dy-f*sy)<best+tolerance)return WEAK;
            }
            if(limit-match<=Math.max(6,accuracy*1.5))return END;
            if(Math.abs(delta(angle,bearing))>35)return WEAK;
            // Use raw projections for safety gates and smooth only the displayed distance.
            double raw=limit-match;
            double gain=last==0?1:1-Math.exp(-(t-last)/1150.0);
            if(last==0||Math.abs(raw-remaining)>.9)
                remaining=Math.min(raw+1.5,remaining+(raw-remaining)*gain);
            last=t;progress=match;bearing=angle;
            return GOOD;
        }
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
