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
        System.out.println(checks+" direction checks passed");
    }
}


