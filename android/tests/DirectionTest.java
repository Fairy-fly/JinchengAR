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
        System.out.println(checks+" direction checks passed");
    }
}

