package cn.jincheng.guide;

public class DirectionTest {
    static int checks;
    static void check(boolean ok){
        if(!ok)throw new AssertionError("Case "+(checks+1));
        checks++;
    }
    public static void main(String[] args){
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
        for(int i=1;i<=120;i++){
            int frame=m.glide(i*33,i*.04,0,359,false);
            check(frame>=14&&frame<=29);
            check(m.lead>=2&&m.lead<=4);
        }
        for(int i=121;i<=220;i++)m.glide(i*33,4.8,0,1,false);
        check(m.glide(7300,4.8,0,1,false)==41);
        check(m.glide(7333,4.8,0,1,true)==42);
        check(m.bank==0&&m.drift==0);
        System.out.println(checks+" direction checks passed");
    }
}


