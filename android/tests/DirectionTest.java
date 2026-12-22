package cn.jincheng.guide;

public class DirectionTest {
    static int checks;
    static void check(boolean ok){
        if(!ok)throw new AssertionError("Case "+(checks+1));
        checks++;
    }
    public static void main(String[] args){
        for(int turn:new int[]{-1,1,2}){
            GuideMotion lane=new GuideMotion(),corner=new GuideMotion();
            lane.configure(true,true);corner.configure(true,true);
            float last=0;
            for(int t=10;t<=4010;t+=40){
                lane.flow(t,0,false);
                float f=corner.flow(t,turn,false);
                check(f>=0&&f<1);
                if(t>3500)check((f-last+1)%1<.012);
                last=f;
                lane.glide(t,0,-t*.001,0,false);
                corner.glide(t,0,-t*.001,0,false);
            }
            check(lane.lead-corner.lead>.25f);
            check(corner.flow(4050,turn,true)==-1);
            check(corner.flow(4090,0,false)>.02);
            corner.reset();
            check(corner.flow(8000,turn,false)==0);
        }
        check(Direction.delta(1,359)==2);
        check(Direction.delta(359,1)==-2);
        check(Direction.delta(180,0)==-180);
        check(Direction.usableFix(10000,15,30));
        check(!Direction.usableFix(10001,3,300));
        check(!Direction.usableFix(750,16,200));
        check(!Direction.usableFix(700,12,21));
        check(!Direction.usableFix(700,0,55));
        check(!Direction.usableFix(-1,3,55));
        check(!Direction.usableFix(1,2,Double.NaN));
        Direction.North n=new Direction.North();
        for(int i=0;i<6;i++)check(!n.update(100+i*100,i*5,90+i*5));
        check(n.update(700,30,120));
        // When world north lies along +X, target east points along +Z (yaw=180).
        check(Math.abs(n.yaw(90)-Math.PI)<1e-6);
        check(n.update(800,55,145));
        check(!n.update(900,0,145));
        n.reset();
        for(int i=0;i<8;i++)n.update(100+i*100,0,i%2==0?359:1);
        check(n.update(950,0,0));
        check(Math.abs(Math.sin(n.yaw(0)))<Math.sin(Math.toRadians(.2)));
        check(!n.update(1600,0,0));
        GuideMotion m=new GuideMotion();
        check(m.check(100,0,0,354,6)==GuideMotion.HOLD);
        check(m.check(800,.02,0,0,0)==GuideMotion.ALIGN);
        check(m.check(900,.02,0,2,-2)==GuideMotion.ALIGN);
        check(m.check(1000,.23,0,2,-2)==GuideMotion.HOLD);
        check(m.check(1800,.24,0,2,-2)==GuideMotion.ALIGN);
        check(m.check(2000,.25,0,42,-42)==GuideMotion.LEFT);
        check(m.check(2200,.25,0,326,34)==GuideMotion.RIGHT);
        check(m.check(2400,.25,0,0,0)==GuideMotion.HOLD);
        check(m.check(3300,.25,0,0,0)==GuideMotion.ALIGN);
        check(m.check(3400,.25,0,Double.NaN,Double.NaN)==GuideMotion.WAIT);
        check(m.check(3500,.25,0,0,0)==GuideMotion.HOLD);
        check(GuideMotion.frame(0,false)==1);
        check(GuideMotion.frame(999,false)==13);
        check(GuideMotion.frame(1000,false)==14);
        check(GuideMotion.frame(2299,false)==29);
        check(GuideMotion.frame(2300,false)==30);
        check(GuideMotion.frame(3400,false)==41);
        check(GuideMotion.frame(5500,false)==42);
        check(GuideMotion.progress(500,false)==0);
        check(GuideMotion.progress(1800,false)>.5f);
        check(GuideMotion.progress(2400,false)==1);
        check(GuideMotion.progress(0,true)==1);
        for(int i=0;i<30000;i+=25){
            check(GuideMotion.frame(i,true)==42);
            check(GuideMotion.frame(i,false)>=1&&GuideMotion.frame(i,false)<=53);
        }
        double meter=1.0/111195;
        Direction.Leg leg=new Direction.Leg(new double[]{0,40*meter,40*meter},
                new double[]{0,0,30*meter},0,70,0,40);
        check(leg.turn==1);
        check(leg.update(0,0,4,1000)==Direction.Leg.GOOD);
        check(leg.update(0,0,4,1000)==Direction.Leg.WEAK);
        check(leg.update(0,0,12,2000)==Direction.Leg.WEAK);
        check(leg.update(2*meter,22*meter,4,2000)==Direction.Leg.WEAK);
        check(leg.update(32*meter,0,4,2000)==Direction.Leg.WEAK);
        for(int i=1;i<=16;i++)check(leg.update(2*i*meter,0,4,1000+i*1000)==Direction.Leg.GOOD);
        check(leg.update(35*meter,0,4,19000)==Direction.Leg.END);
        double[] bendLat={0,40*meter,40*meter,40*meter};
        double[] bendLng={0,0,-.30*meter,32*meter};
        check(new Direction.Leg(bendLat,bendLng,0,72,0,40).turn==-1);
        check(new Direction.Leg(bendLat,bendLng,0,39.8,0,40).turn==0);
        check(new Direction.Leg(bendLat,bendLng,0,40,0,40).turn==-1);
        check(new Direction.Leg(new double[]{0,40*meter,0},new double[]{0,0,0},0,80,0,40).turn==2);
        // The web tracker discards sub-5 cm segments. Their lengths must not
        // accumulate into a false residual at the next instruction boundary.
        double[] fineLat=new double[23],fineLng=new double[23];
        for(int i=0;i<=20;i++)fineLat[i]=.04*i*meter;
        fineLat[21]=fineLat[22]=40.8*meter;
        fineLng[22]=20*meter;
        check(new Direction.Leg(fineLat,fineLng,0,60,0,40).turn==1);
        Direction.Leg endOnly=new Direction.Leg(new double[]{0,40*meter,40*meter},
            new double[]{0,0,20*meter},19,26,0,21);
        check(endOnly.turn==0);
        check(endOnly.update(19*meter,0,4,1000)==Direction.Leg.GOOD);
        check(endOnly.update(21*meter,0,4,2000)==Direction.Leg.END);
        for(int i=1;i<=120;i++){
            int frame=m.glide(i*33,i*.04,0,359,false);
            check(frame>=14&&frame<=29);
            check(m.lead>=2&&m.lead<=4);
        }
        for(int i=121;i<=220;i++)m.glide(i*33,4.8,0,1,false);
        check(m.glide(7300,4.8,0,1,false)==41);
        check(m.glide(7333,4.8,0,1,true)==42);
        check(m.bank==0&&m.drift==0);
        // Distance label ignores sub-metre jitter but end checks above use raw measurements.
        Direction.Leg near=new Direction.Leg(new double[]{0,50*meter},new double[]{0,0},0,50,0,50);
        check(near.update(0,0,3,1000)==Direction.Leg.GOOD);
        check(near.update(.45*meter,0,3,1500)==Direction.Leg.GOOD);
        check(Math.abs(near.remaining-50)<.01);
        check(near.update(4*meter,0,3,2000)==Direction.Leg.GOOD);
        check(near.remaining>=46&&near.remaining<=47.5);
        for(int period:new int[]{16,33,65}){
            GuideMotion flight=new GuideMotion();
            int clip=0;
            for(int i=1;i*period<=2800;i++){
                double tremor=(i%2==0?.007:-.007);
                clip=flight.glide(i*period,tremor,0,359,false);
                check(Math.abs(flight.centerX)<=.0071);
                check(Math.abs(flight.bank)<1);
            }
            check(clip==41);
            for(int t=2800+period;t<=5500;t+=period){
                double x=(t-2800)*.0014;
                clip=flight.glide(t,x,0,1,false);
                check(flight.centerX<=x&&flight.centerX>x-.2);
                check(Math.abs(flight.bank)<2);
                check(flight.lift>=.03&&flight.lift<.2);
            }
            check(clip>=14&&clip<=29);
            check(flight.lead>2.6);
            flight.reset();
            check(flight.glide(5501,30,-20,170,false)==14);
            check(flight.centerX==30&&flight.centerZ==-20);
        }
        for(boolean spring:new boolean[]{true,false}){
            GuideMotion walk=new GuideMotion();
            walk.configure(true,spring);
            int planted=spring?78:42,base=54;
            check(walk.projectedClip(700,true,0)==planted);
            check(walk.projectedClip(2050,false,0)>=base&&walk.projectedClip(2050,false,0)<base+16);
            for(int t=33;t<2400;t+=33){
                int f=walk.glide(t,t*.0012,0,3,false);
                if(t>650)check(f>=base&&f<base+16);
                check(walk.lift==0&&walk.drift==0&&walk.lead>=2.25f&&walk.lead<=2.71f);
                check(Math.abs(walk.bank)<2);
            }
            check(walk.lead>2.55);
            for(int t=2400;t<5400;t+=33)walk.glide(t,2.88,0,3,false);
            int waitingPose=walk.glide(5401,2.88,0,3,false);
            check(spring?waitingPose>=79&&waitingPose<=106:waitingPose==41);
            check(walk.glide(5433,2.88,0,3,true)==planted);
            walk.reset();
            check(walk.glide(5466,9,0,3,false)==planted);
            walk.configure(false,spring);
            if(spring){
                check(walk.projectedClip(1000,false,17)==78);
                check(walk.projectedClip(1300,false,17)==74);
                check(walk.projectedClip(1599,false,17)==70);
                check(walk.projectedClip(1600,false,17)==17);
                check(walk.descent(1300,false)==.5f);
            }
        }
        for(int period:new int[]{16,33,65}){
            GuideMotion feet=new GuideMotion();
            feet.configure(true,true);
            long t=1000;
            for(int i=0;i<90;i++,t+=period){
                float wobble=i%2==0?0:.007f;
                feet.glide(t,wobble,0,0,false);
                check(feet.place(t,0,0,wobble,-2.3f,false));
                check(feet.footX==0&&feet.footZ==-2.3f);
            }
            // World-map refinement translates both camera and anchor together.
            check(feet.place(t,.1f,.05f,.1f,-2.25f,false));
            check(Math.abs(feet.footX-.1)<.0001&&Math.abs(feet.footZ+2.25)<.0001);
            int clips=0;
            float last=feet.footZ;
            long start=t;
            for(t+=period;t<start+4400;t+=period){
                float z=.05f-(t-start)*.001f;
                int raw=feet.glide(t,.1f,z,0,false);
                check(feet.place(t,.1f,.05f,.1f,z-2.3f,false));
                int clip=feet.contactClip(raw,false);
                if(clip>=54&&clip<70)clips|=1<<(clip-54);
                check(feet.footZ<=last+.0001&&last-feet.footZ<=.00221*period);
                last=feet.footZ;
            }
            check(Integer.bitCount(clips)>=10);
            check(!feet.place(t,0,0,20,0,false));
            check(!feet.place(t,0,0,Float.NaN,0,false));
            check(!feet.place(t+500,0,0,0,last,false));
            feet.reset();
            check(feet.place(t+600,0,0,20,0,false)&&feet.footX==20);
        }
        for(int resume:new int[]{8900,11000})for(int dt:new int[]{16,33,65}){
            GuideMotion companion=new GuideMotion();
            companion.configure(true,true);
            double z=0;
            float slow=0,fast=0,still=0;
            int turns=0,waves=0,nods=0;
            for(int t=dt;t<14500;t+=dt){
                double speed=t<2900?.38:t<5900?1.42:t<resume?0:resume==8900?1.9:1.2;
                z-=speed*dt*.001;
                int raw=companion.glide(t,0,z,0,false);
                check(companion.place(t,0,0,0,companion.centerZ-companion.lead,false));
                int clip=companion.contactClip(raw,false);
                if(clip>=79&&clip<=106)waves++;
                if(clip>=107&&clip<=118)nods++;
                if(t<2850)slow=companion.lead;
                if(t<5800)fast=companion.lead;
                if(t<7500)still=companion.footZ;
                if(t>=7500&&t<resume){
                    check(companion.waiting());
                    check(still==companion.footZ);
                    if(clip==41||(clip>=79&&clip<=106))turns++;
                }
                if(t>13000)check(!companion.waiting()&&clip>=54&&clip<70);
            }
            check(turns>8&&fast>slow+.18&&slow>2.32);
            check(waves>=5);
            if(resume==8900)check(nods>=1);
            companion.reset();
            check(!companion.waiting());
        }
        check(GuideMotion.invitationFor(true,1,22,4)==GuideMotion.QUIET);
        check(GuideMotion.invitationFor(true,0,42,9)==GuideMotion.QUIET);
        check(GuideMotion.invitationFor(false,0,42,4)==GuideMotion.WAVE);
        check(GuideMotion.invitationFor(true,0,42,4)==GuideMotion.INTRODUCE);
        for(boolean walk:new boolean[]{false,true})for(int dt:new int[]{16,33,65}){
            for(int cut:new int[]{0,4800,5500}){
                GuideMotion guide=new GuideMotion();
                guide.configure(walk,true);
                int count=0,peak=0;
                double z=0;
                for(int t=dt;t<15500;t+=dt){
                    if(t<2300||t>=7300&&t<9700)z-=dt*.001;
                    int cue=cut>0&&t>=cut&&t<6500?GuideMotion.QUIET:GuideMotion.INTRODUCE;
                    int clip=guide.glide(t,0,z,0,false,cue);
                    if(clip>=119){
                        count++;
                        peak=Math.max(peak,clip);
                        check(clip<=142&&t<7100&&guide.waiting());
                        if(cut>0)check(t<cut+300);
                    }
                    check(clip<79||clip>106);
                }
                check(count>0);
                if(cut==0)check(peak==142);
            }
        }
        for(boolean walk:new boolean[]{false,true})for(int dt:new int[]{16,33,65}){
            for(String trial:new String[]{"complete","turn","weak","restart","still","other","cold","reverse","bend"}){
                GuideMotion guide=new GuideMotion();
                guide.configure(walk,!trial.equals("other"));
                double z=0;
                int first=0,last=0,peak=0,previous=0;
                final int cut=24500;
                for(int t=dt;t<55000;t+=dt){
                    if(t<2300&&!trial.equals("cold")||t>=cut&&t<cut+2400&&trial.equals("restart"))z-=dt*.001;
                    if(t>=18000&&t<19000&&trial.equals("reverse"))z+=dt*.0005;
                    boolean straight=!trial.equals("bend")&&!(trial.equals("turn")&&t>=cut&&t<cut+200);
                    int cue=trial.equals("weak")&&t>=cut?GuideMotion.QUIET:GuideMotion.WAVE;
                    int clip=guide.glide(t,0,z,0,trial.equals("still"),cue,straight);
                    if(clip>=143){
                        check(t>22000&&t<27000&&clip<=174);
                        if(first==0){
                            check(previous==41&&clip==143);
                            first=t;
                        }else check(t-last==dt);
                        peak=Math.max(peak,clip);
                        last=t;
                    }
                    previous=clip;
                }
                switch(trial){
                    case "complete":check(peak==174&&last-first>=2200&&last-first<=2300);break;
                    case "restart":check(first>0&&last<cut+600);break;
                    case "weak":case "turn":check(first>0&&last<cut+300);break;
                    default:check(first==0);
                }
            }
        }
        double[] shore={-.001,.00014,.001,.00014,.001,.0003,-.001,.0003};
        check(GuideMotion.lakeOnRight(shore,0,0,0,4));
        check(!GuideMotion.lakeOnRight(shore,0,0,180,4));
        check(!GuideMotion.lakeOnRight(shore,0,0,90,4));
        check(!GuideMotion.lakeOnRight(shore,0,0,0,8));
        check(!GuideMotion.lakeOnRight(shore,0,-.002,0,4));
        for(boolean walk:new boolean[]{false,true})for(String trial:new String[]{"ok","quiet","weak","turn","still","other","restart"}){
            GuideMotion g=new GuideMotion();
            g.configure(walk,!trial.equals("other"));
            int first=0,last=0,peak=0;
            for(int t=1;t<10000;t+=33){
                double z=-Math.min(t,2400)*.001;
                if(trial.equals("restart")&&t>=4250)z-=(t-4250)*.001;
                int cue=trial.equals("quiet")||trial.equals("weak")&&t>=4250?GuideMotion.QUIET:GuideMotion.LAKE;
                int frame=g.glide(t,0,z,0,trial.equals("still"),cue,!trial.equals("turn"));
                if(frame>=175){
                    if(first==0){first=t;check(frame==175);}
                    else check(t-last==33);
                    last=t;peak=Math.max(peak,frame);
                    check(frame<=198);
                    if(walk)check(g.contactClip(frame,false)==frame);
                }
            }
            if(trial.equals("ok"))check(peak==198&&last-first>=1750&&last-first<=1850);
            else if(trial.equals("weak")||trial.equals("restart"))check(first!=0&&last<4750);
            else check(first==0);
        }
        for(int dt:new int[]{16,33,65})for(String trial:new String[]{"close","away","drift","turn","weak","still","other","fly","missing","restart","lost"}){
            GuideMotion g=new GuideMotion();
            boolean walk=!trial.equals("fly"),reduced=trial.equals("still");
            g.configure(walk,!trial.equals("other"));
            int first=0,last=0,peak=0;
            float plantedZ=0;
            for(int t=1;t<17500;t+=dt){
                double displacement=Math.max(0,Math.min(1700,t-10600))*.00017;
                if(trial.equals("away"))displacement*=-1;
                if(trial.equals("drift"))displacement=.025*Math.sin(.005*t);
                if(trial.equals("restart")&&t>12400)displacement+=(t-12400)*.0007;
                double z=-Math.min(t,2750)*.00095-displacement;
                int cue=trial.equals("weak")||trial.equals("lost")&&t>=12400?GuideMotion.QUIET:GuideMotion.WAVE;
                int raw=g.glide(t,0,z,0,reduced,cue,!trial.equals("turn"));
                if(walk&&!trial.equals("missing")){
                    float origin=t<11000?0:.35f;
                    check(g.place(t,0,origin,0,origin+g.centerZ-g.lead,reduced));
                    if(t<10600)plantedZ=g.footZ;
                    else if(!trial.equals("restart"))check(Math.abs(g.footZ-origin-plantedZ)<.0001);
                }
                if(t>=10500&&raw>=30&&raw<=41){
                    if(first==0)first=t;
                    last=t;peak=Math.max(peak,raw);
                }
                if(t>=10500&&!trial.equals("restart"))check(raw<79);
            }
            if(trial.equals("close"))check(first>11600&&peak==41&&last-first>2000&&last-first<2300);
            else if(trial.equals("restart")||trial.equals("lost"))check(first>0&&last<13200);
            else if(trial.equals("other"))check(first>11000&&last-first>3200); // independent idle cycle
            else check(first==0);
        }
        check(GuideMotion.foreground(1000,2));
        check(!GuideMotion.foreground(0,2)&&!GuideMotion.foreground(1900,2));
        check(!GuideMotion.foreground(2500,2)&&!GuideMotion.foreground(1000,Float.NaN));
        float dark=GuideMotion.exposure(1,.02f,100);
        check(dark<1&&dark>.7f);
        check(GuideMotion.exposure(dark,Float.NaN,33)>dark);
        check(GuideMotion.exposure(1,15f,2000)<=1.12f);
        // Camera and anchor are corrected together. Keep the walking origin
        // continuous across new anchors, including after a map correction.
        GroundTrace trace=new GroundTrace();
        check(trace.supportedLead(100,2.5f,d->false)==0);
        float edge=trace.supportedLead(133,2.5f,d->d<=2.033f);
        check(edge>1.99f&&edge<=2.00f);
        float expanded=trace.supportedLead(166,2.5f,d->true);
        check(expanded>edge&&expanded-edge<.019f);
        check(trace.supportedLead(199,2.5f,d->d<1.8f)==0);
        trace.reset();
        check(trace.supportedLead(232,2.5f,d->true)==2.5f);
        check(trace.supportedLead(265,Float.NaN,d->true)==0);
        trace.reset();
        float shift=0,origin=0;
        for(int i=0;i<600;i++){
            if(i==240)shift=.42f;
            if(i==180||i==400){
                origin=i*.033f;
                trace.rebase(0,0,shift-origin);
            }
            float eye=shift-i*.033f;
            check(trace.update(1+33L*i,0,1.55f,eye,0,0,shift-origin,.018f));
            check(Math.abs(trace.z+i*.033f)<.0001);
            check(Math.abs(trace.floor-.018f)<.0001);
        }
        check(!trace.update(19801,0,1.55f,0,0,0,0,0));
        trace.reset();
        check(trace.update(20000,0,1.55f,0,0,0,0,0));
        check(!trace.update(20350,0,1.55f,0,0,0,0,0));
        check(!trace.update(20033,Float.NaN,1.55f,0,0,0,0,0));
        System.out.println(checks+" direction checks passed");
    }
}
