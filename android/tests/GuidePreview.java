package cn.jincheng.guide;

import android.app.Activity;
import android.graphics.Color;
import android.os.*;
import android.view.*;
import android.widget.*;

/** Standalone rendering fixture. Never included in the shipping application. */
public final class GuidePreview extends Activity {
    private final GuideLayer[] cells=new GuideLayer[6];
    private int freeze=-1;
    private TextView title;
    private final Handler handler=new Handler(Looper.getMainLooper());
    private long start;
    private boolean active;
    private final Runnable draw=new Runnable(){
        @Override public void run(){
            if(!active)return;
            long t=freeze>=0?freeze:(SystemClock.elapsedRealtime()-start)%9200;
            for(GuideLayer cell:cells){
                float w=cell.getWidth(),h=cell.getHeight();
                float[] xy={.5f*w,.68f*h,.74f*w,.78f*h,.60f*w,.77f*h,.62f*w,.90f*h,
                            .38f*w,.90f*h,.40f*w,.77f*h,.26f*w,.78f*h,
                            .5f*w,(.77f-.13f*GuideMotion.progress(t,false))*h,.55f*h};
                cell.present(xy,GuideMotion.frame(t,false),false);
            }
            handler.postDelayed(this,50);
        }
    };
    @Override protected void onCreate(Bundle state){
        super.onCreate(state);
        freeze=getIntent().getIntExtra("ms",-1);
        LinearLayout group=new LinearLayout(this);
        group.setOrientation(LinearLayout.VERTICAL);
        group.setBackgroundColor(Color.rgb(37,75,68));
        group.setFitsSystemWindows(true);
        title=new TextView(this);
        title.setGravity(Gravity.CENTER);
        title.setTextColor(Color.WHITE);title.setTextSize(17);
        title.setText("原生绘制测试 · 模拟坐标");
        group.addView(title,-1,140);
        for(int row=0;row<3;row++){
            LinearLayout line=new LinearLayout(this);
            for(int i=row*2;i<row*2+2;i++){
                cells[i]=new GuideLayer(this,i,false);
                cells[i].setBackgroundColor(0xffe4ebdb);
                line.addView(cells[i],new LinearLayout.LayoutParams(0,-1,1));
            }
            group.addView(line,new LinearLayout.LayoutParams(-1,0,1));
        }
        setContentView(group);
        if(getIntent().getBooleanExtra("fallback",false)){
            startActivityForResult(new android.content.Intent(this,GuideActivity.class),9);
        }
    }
    @Override protected void onActivityResult(int request,int result,android.content.Intent data){
        super.onActivityResult(request,result,data);
        if(request==9&&data!=null&&data.hasExtra("error")){
            String message=data.getStringExtra("error");
            title.setText("降级测试 · "+message);
            android.util.Log.i("GuideFixture",message);
        }
    }
    @Override protected void onResume(){super.onResume();start=SystemClock.elapsedRealtime();active=true;handler.post(draw);}
    @Override protected void onPause(){active=false;handler.removeCallbacks(draw);super.onPause();}
    @Override protected void onDestroy(){for(GuideLayer cell:cells)cell.close();super.onDestroy();}
}

