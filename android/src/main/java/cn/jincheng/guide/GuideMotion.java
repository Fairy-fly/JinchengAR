package cn.jincheng.guide;

/** Sensor-independent gates and clip timing. Coordinates are in metres; times in ms. */
final class GuideMotion {
    static final long STEP_START=1000,STEP_END=2300;
    static final int ALIGN=0,LEFT=-1,RIGHT=1,HOLD=2,WAIT=3;
    private long since;
    private double baseX,baseZ,baseYaw;
    private boolean locked;
    private long sample,velocitySample,blink;
    private double eyeX,eyeZ,pace,look,azimuth,velocity,travel,roll;
    float centerX,centerZ;
    private boolean gliding,walking,spring;
    private double stride,spacing,footSpeed;
    private double greeting,nod;
    static final int QUIET=0, WAVE=1, INTRODUCE=2, LAKE=4;
    private boolean lakeSeen,lakeStop,lakeExit;
    private double lakePhase;
    // The side glance faces screen right. Project the nearest point of each
    // shoreline segment into camera-relative east/north coordinates.
    static boolean lakeOnRight(double[] ring,double lat,double lng,double bearing,float accuracy){
        if(ring.length<6||ring.length%2!=0||!(accuracy>0&&accuracy<=6))return false;
        double scale=111195*Math.cos(Math.toRadians(lat)),a=Math.toRadians(bearing);
        double best=Double.POSITIVE_INFINITY,right=0;
        for(int i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
            double x=(ring[j+1]-lng)*scale,y=(ring[j]-lat)*111195;
            double dx=(ring[i+1]-ring[j+1])*scale,dy=(ring[i]-ring[j])*111195;
            if(!Double.isFinite(x+y+dx+dy))return false;
            double f=Math.max(0,Math.min(1,-(x*dx+y*dy)/Math.max(.0001,dx*dx+dy*dy)));
            x+=dx*f;y+=dy*f;
            double d=Math.hypot(x,y);
            if(d<best){best=d;right=x*Math.cos(a)-y*Math.sin(a);}
        }
        return best<28&&right>Math.max(accuracy+4,.78*best);
    }
    private static final int SETTLE=3;
    private static final long LONG_PAUSE=19000;
    private long stableRest,nextSettle;
    private boolean shifted;
    private int invitation;
    private int gestureLength(){return invitation==SETTLE?32:invitation==INTRODUCE?24:28;}
    private long nextInvitation;
    private boolean introduced,closing;
    static int invitationFor(boolean landmark,int turn,double remaining,float accuracy){
        if(!(accuracy>0&&accuracy<=7&&remaining>=30))return QUIET;
        return landmark&&turn==0&&remaining<=65?INTRODUCE:WAVE;
    }
    private boolean hasWalked;
    boolean waiting(){return sample!=0&&!gliding&&blink>=580;}
    private long footprintTime;
    private double anchorDx,anchorDz;
    private long nearUntil,nextNear,baselineTime;
    private double baselineGap;
    private boolean noticed;

    // GroundTrace and place() share an anchor-relative metre frame, even
    // across anchor replacement. A flying guide has no fixed footpoint.
    private boolean closeGlance(long t,double turn,int cue,boolean straight,boolean reduced){
        if(gliding)noticed=false;
        boolean window=blink>=6500&&(blink<15500||blink>=26000);
        double dx=anchorDx-centerX,dz=anchorDz-centerZ;
        double gap=Math.hypot(dx,dz);
        if(!walking||!spring||!hasWalked||!window||!straight||cue==QUIET||cue==LAKE||
                reduced||Math.abs(turn)>4||footprintTime==0||t-footprintTime>180||
                !(gap>1.55&&gap<3.25)||dx*Math.sin(course())-dz*Math.cos(course())<gap*.95){
            baselineTime=nearUntil=0;
            return false;
        }
        if(nearUntil>t)return true;
        if(noticed||t<nextNear||look>0||lakeStop||blink>=LONG_PAUSE&&greeting>0)return false;
        if(baselineTime==0||t-baselineTime>3600||gap>baselineGap+.10){
            baselineGap=gap;baselineTime=t;
        }
        if(t-baselineTime<650||baselineGap-gap<.21||gap>2.45)return false;
        nearUntil=t+1340;
        nextNear=t+45000;
        noticed=true;
        nextSettle=Math.max(nextSettle,t+15000);
        return true;
    }
    float footX,footZ;
    // Measure the commanded footpoint relative to the AR anchor. Camera sway
    // and compass drift must not move a planted guide at a standstill.
    boolean place(long t,float ax,float az,float x,float z,boolean reduced){
        double dx=x-ax,dz=z-az;
        if(!Double.isFinite(dx+dz))return false;
        if(footprintTime==0){
            anchorDx=dx;anchorDz=dz;
        }else{
            double length=Math.hypot(dx-anchorDx,dz-anchorDz);
            long dt=t-footprintTime;
            if(dt<0||dt>300||length>1.25)return false;
            // Shrinking the desired gap on slowdown must not pull the guide
            // backwards. Let the user close the gap by walking towards her.
            double forward=(dx-anchorDx)*Math.sin(course())-(dz-anchorDz)*Math.cos(course());
            if(gliding && look==0 && lakePhase==0 && length>.012 && forward>=-.01){
                double speed=Math.min(2.2,pace+Math.min(.72,2.7*length));
                footSpeed+=(speed-footSpeed)*(1-Math.exp(-dt/135.0));
                double distance=Math.min(.001*footSpeed*dt,(length-.012)*(1-Math.exp(-dt/86.0)));
                anchorDx+=(dx-anchorDx)*distance/length;
                anchorDz+=(dz-anchorDz)*distance/length;
                // At a slow pace match the little model's 34 cm cycle. At normal
                // human speed limit cadence so it does not turn into a sprint.
                if(!reduced)stride=(stride+16*Math.min(distance/.34,.00185*dt))%16;
            }else footSpeed=0;
        }
        footprintTime=t;
        footX=(float)(ax+anchorDx);footZ=(float)(az+anchorDz);
        return true;
    }
    int contactClip(int previous,boolean reduced){
        return gliding&&look==0&&lakePhase==0&&!reduced?stepClip(stride):previous;
    }
    static boolean foreground(int millimetres,float cameraDepth){
        return millimetres>=100 && millimetres<cameraDepth*1000-180;
    }
    static float exposure(float previous,float intensity,long dt){
        float target=Float.isFinite(intensity)&&intensity>0?
            Math.max(.69f,Math.min(1.12f,.63f+.44f*(float)Math.sqrt(intensity))):1f;
        return previous+(target-previous)*(float)(1-Math.exp(-Math.min(300,Math.max(0,dt))/275.));
    }
    private static final long LAND=600;
    void configure(boolean walk,boolean springModel){
        introduced=lakeSeen=false;nextInvitation=nextSettle=nextNear=0;
        walking=walk;spring=springModel;reset();
    }
    // Each character has separate flight (14–29) and walking (54–69) cycles.
    private int stepClip(double phase){
        return 54+(int)Math.floor(phase)%16;
    }
    private int planted(){return spring?78:42;}
    float descent(long elapsed,boolean still){
        if(still||!spring)return 0;
        double u=Math.max(0,Math.min(1,(elapsed-STEP_START)/(double)LAND));
        return (float)(1-u*u*(3-2*u));
    }
    int projectedClip(long elapsed,boolean still,int liveFrame){
        if(!walking){
            if(spring&&!still&&elapsed>=STEP_START&&elapsed<STEP_START+LAND)
                return 70+Math.round(8*descent(elapsed,false));
            if(elapsed>=STEP_START&&liveFrame>0)return liveFrame;
            return frame(spring&&elapsed>=STEP_START+LAND?elapsed-LAND:elapsed,still);
        }
        if(still)return planted();
        if(elapsed<STEP_START)return frame(elapsed,false);
        if(liveFrame>0)return liveFrame;
        long t=elapsed;
        if(t<STEP_END)return stepClip(16*progress(t,false));
        int rest=frame(t,false);
        return rest>=42?planted():rest;
    }
    float approach(long elapsed,boolean still){
        return progress(elapsed-(spring&&!walking?LAND:0),still);
    }
    float drift,lift,lead,bank;
    private long flowTime;
    private float caution,flow;
    float caution(){return caution;}
    // Ease the virtual lead and the ground lights together. Never rotate the
    // ground arrow toward a side road before the user confirms the junction.
    float flow(long now,int turn,boolean still){
        long elapsed=now-flowTime;
        flowTime=now;
        if(still){caution=flow=0;return -1;}
        if(elapsed<=0||elapsed>300)return flow;
        caution+=((turn==0?0:1)-caution)*(1-Math.exp(-elapsed/420.0));
        flow=(flow+elapsed*(1-.63f*caution)/1550f)%1;
        return flow;
    }

    /** Filter AR odometry independently of GPS. Ease out and reverse the glance on restart. */
    int glide(long t,double x,double z,double heading,boolean reduced){
        return glide(t,x,z,heading,reduced,WAVE);
    }
    int glide(long t,double x,double z,double heading,boolean reduced,int cue){
        return glide(t,x,z,heading,reduced,cue,true);
    }
    int glide(long t,double x,double z,double heading,boolean reduced,int cue,boolean straight){
        if(sample==0||t<=sample||t-sample>300){
            velocitySample=sample=t;eyeX=x;eyeZ=z;pace=look=velocity=roll=0;
            stride=travel=blink=0;gliding=shifted=false;stableRest=0;azimuth=heading;
            spacing=2.25;footSpeed=greeting=nod=0;hasWalked=false;
            lakeStop=false;lakePhase=0;
            baselineTime=nearUntil=0;noticed=false;
            centerX=(float)x;centerZ=(float)z;
        }
        long dt=t-sample;
        // Net movement across several frames rejects hand tremor.
        if(t-velocitySample>=195){
            double scale=1000.0/(t-velocitySample);
            double vx=(x-eyeX)*scale,vz=(z-eyeZ)*scale;
            double speed=Math.hypot(vx,vz);
            shifted=speed>=.14;
            double forward=vx*Math.sin(course())-vz*Math.cos(course());
            velocity=speed<.14||forward<-.12?0:Math.min(2.2,speed);
            velocitySample=t;eyeX=x;eyeZ=z;
        }
        double oldPace=pace;
        pace+=(velocity-pace)*(1-Math.exp(-dt/(velocity>pace?245.0:225.0)));
        // Filter the ground reference in world coordinates, never the camera projection.
        double follow=1-Math.exp(-dt/108.0);
        centerX+=(x-centerX)*follow;centerZ+=(z-centerZ)*follow;
        double turn=Direction.delta(heading,azimuth);
        azimuth=Direction.wrap(azimuth+turn*(1-Math.exp(-dt/240.0)));
        gliding=pace>(gliding?.145:.235);
        sample=t;
        if(gliding)blink=0;else blink+=dt;
        // Let the heel settle before turning. Brief pauses do not cause
        // repeated checks; on a long wait relax and glance again.
        // One quiet second glance on long stops, never a looping performance.
        // Raw motion catches backwards steps that the forward pace rejects.
        boolean calm=spring&&hasWalked&&!reduced&&!gliding&&!shifted&&straight&&
            Math.abs(turn)<5&&cue!=QUIET;
        stableRest=calm?stableRest+dt:0;
        long restPhase=spring?blink:blink%7650;
        boolean checking=restPhase>=580&&restPhase<3850;
        if(gliding)lakeStop=false;
        if(calm&&cue==LAKE&&!lakeSeen&&t>=nextInvitation&&blink>=580&&blink<850&&
                stableRest>=440&&look==0){
            lakeStop=lakeSeen=true;lakeExit=false;lakePhase=1;
            nextInvitation=t+90000;
            nextSettle=Math.max(nextSettle,nextInvitation);
        }else if(lakePhase>0){
            lakeExit|=!calm||cue!=LAKE;
            lakePhase+=dt*(lakeExit?(lakePhase<13?-.06:.06):.013);
            if(reduced||lakePhase<=0||lakePhase>=25)lakePhase=0;
        }
        if(lakeStop||lakePhase>0)checking=false;
        if(spring&&blink>=LONG_PAUSE){
            checking=blink>=LONG_PAUSE+580&&blink<LONG_PAUSE+3850&&stableRest>=12000&&
                (t>=nextSettle||greeting>0);
        }
        if(closeGlance(t,turn,cue,straight,reduced))checking=true;
        double duration=checking?840:gliding?-(470-Math.min(165,pace*140)):-830;
        if(gliding)hasWalked=true;
        // One invitation per stop. Never wave on first acquiring the ground.
        int reaction=lakePhase>0?174+Math.max(1,Math.min(24,(int)Math.round(lakePhase))):0;
        if(spring&&hasWalked&&!reduced&&look==1){
            if(!gliding&&blink>=1510&&blink<1850&&greeting==0&&nod==0&&
                    cue!=QUIET&&t>=nextInvitation&&velocity==0){
                invitation=cue==INTRODUCE&&!introduced?INTRODUCE:WAVE;
                introduced|=invitation==INTRODUCE;
                nextInvitation=t+45000;
                closing=false;
                greeting=1;
            }else if(blink>=LONG_PAUSE+1510&&blink<LONG_PAUSE+1850&&
                    stableRest>=12000&&t>=nextSettle&&greeting==0&&nod==0){
                invitation=SETTLE;
                nextSettle=t+90000;
                nextInvitation=Math.max(nextInvitation,t+15000);
                closing=false;
                greeting=1;
            }else if(greeting>0){
                // All clips start and end at pose 41. On interruption take
                // the shorter path back, even if the signal recovers mid-exit.
                int end=gestureLength()+1;
                closing|=gliding||velocity>.2||cue==QUIET||
                    (invitation==SETTLE?!calm:blink>=3800)||
                    (invitation==INTRODUCE&&cue!=INTRODUCE);
                greeting+=dt*(closing?(greeting<end*.45?-.066:.077):.014);
                if(greeting<=0||greeting>=end)greeting=0;
            }
            if(greeting>0){
                int start=invitation==SETTLE?143:invitation==INTRODUCE?119:79;
                reaction=start-1+Math.max(1,Math.min(gestureLength(),(int)Math.round(greeting)));
            }else if((gliding||nod>0)&&cue!=QUIET){
                nod+=dt*(.023+.026*pace);
                if(nod<13)reaction=106+Math.max(1,Math.min(12,(int)Math.round(nod)));
            }
        }
        if(reaction==0)look=Math.min(1,Math.max(0,look+dt/duration));
        if(look<1||reduced){greeting=nod=0;}
        if(look==0)travel+=dt*(.76+.24*pace)*(1-.20*caution);
        double phase=t*.0028;
        double lean=Math.max(-8,Math.min(8,turn*.54))+.85*Math.sin(phase*.66);
        roll+=(lean-roll)*(1-Math.exp(-dt/130.0));
        bank=reduced?0:(float)roll;
        double push=dt>0?Math.max(-1,Math.min(1,240*(pace-oldPace)/dt)):0;
        drift=reduced?0:(float)(.047*Math.sin(phase*.66));
        lift=reduced?.08f:(float)(.085+.034*Math.sin(phase)+.024*pace+.012*push);
        if(gliding&&look>0&&walking&&spring&&hasWalked&&!reduced){
            // Let a returning pedestrian close the gap during the nod.
            // Do not move the planted feet, or relax the tracking jump gate.
            spacing=Math.max(1.78,spacing-velocity*dt*.001);
        }else if(gliding&&look==0){
            double goal=2.25+Math.min(.46,.31*pace)-.32*caution;
            double delta=(goal-spacing)*(1-Math.exp(-dt/730.0));
            spacing+=Math.max(-.00035*velocity*dt,Math.min(.00032*dt,delta));
        }
        lead=reduced?(walking?2.25f:2.5f):(float)spacing;
        if(walking){
            lift=drift=0;
            bank=gliding&&!reduced?(float)(.24*roll*(1-look)):0;
            if(reduced)return planted();
            if(reaction!=0)return reaction;
            if(look>0)return 30+(int)Math.round(11*look*look*(3-2*look));
            if(gliding){
                return stepClip(stride);
            }
            // Complete the current half-step before the turn towards the user.
            if(stride>0){
                double rest=stride<=8?8:16;
                stride+=dt*.014;
                if(stride<rest)return stepClip(stride);
                stride=0;
            }
            if(blink>4800&&spring)return 42+(int)((blink-4800)/170%12);
            return planted();
        }
        if(reduced)return 42;
        if(reaction!=0)return reaction;
        return look>0?30+(int)Math.round(11*look*look*(3-2*look)):14+(int)(travel/83%16);
    }
    double course(){return Math.toRadians(azimuth);}

    void reset(){since=sample=footprintTime=flowTime=0;flow=caution=0;locked=false;}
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
