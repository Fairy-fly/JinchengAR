package cn.jincheng.guide;

import android.app.ActivityManager;
import android.content.Context;
import android.graphics.*;
import android.view.View;

/** Ground projected arrow plus a camera-facing full-body sprite at the projected footpoint. */
final class GuideLayer extends View {
    static final int FOOT_X=14,FOOT_Y=15,HEIGHT=16;
    private final Paint paint=new Paint(Paint.ANTI_ALIAS_FLAG|Paint.FILTER_BITMAP_FLAG);
    private final Path arrow=new Path();
    private final RectF bounds=new RectF();
    private final SpiritFrames frames;
    private final float density;
    private float[] xy;
    private int frame;
    private boolean aiming;
    GuideLayer(Context context,int index,boolean reduced){
        super(context);
        density=getResources().getDisplayMetrics().density;
        boolean low=context.getSystemService(ActivityManager.class).isLowRamDevice();
        frames=new SpiritFrames(this,index,low||reduced);
        frames.frame(reduced?42:1);
    }
    void present(float[] xy,int frame,boolean aiming){
        this.xy=xy;this.frame=frame;this.aiming=aiming;
        invalidate();
    }
    void clear(){present(null,0,false);}
    void close(){frames.close();}
    @Override protected void onDraw(Canvas c){
        if(xy==null){
            if(aiming){
                float x=getWidth()*.5f,y=getHeight()*.61f,r=21*density;
                paint.setStyle(Paint.Style.STROKE);
                paint.setStrokeWidth(4*density);
                paint.setColor(0x900e3934);
                c.drawCircle(x,y,r,paint);
                paint.setStrokeWidth(2*density);
                paint.setColor(Color.WHITE);
                c.drawCircle(x,y,r,paint);
                paint.setStyle(Paint.Style.FILL);
                c.drawCircle(x,y,2*density,paint);
            }
            return;
        }
        arrow.reset();
        arrow.moveTo(xy[0],xy[1]);
        for(int i=2;i<FOOT_X;i+=2)arrow.lineTo(xy[i],xy[i+1]);
        arrow.close();
        paint.setStyle(Paint.Style.FILL);
        paint.setColor(0xed088571);
        c.drawPath(arrow,paint);
        paint.setStyle(Paint.Style.STROKE);
        paint.setStrokeJoin(Paint.Join.ROUND);
        paint.setStrokeWidth(3*density);
        paint.setColor(Color.WHITE);
        c.drawPath(arrow,paint);
        Bitmap image=frames.frame(frame);
        if(image==null)return;
        float x=xy[FOOT_X],y=xy[FOOT_Y],h=xy[HEIGHT],half=h*.375f;
        paint.setStyle(Paint.Style.FILL);
        // A higher hover casts a lighter, broader contact shadow.
        float flight=xy.length>18?xy[17]:0;
        boolean walking=xy.length>19&&xy[19]==1;
        float radius=h*((walking?.112f:.15f)+.18f*flight);
        paint.setColor(Color.argb((int)(88-235*flight),36,67,56));
        c.drawOval(x-radius,y-radius*.14f,x+radius,y+radius*.14f,paint);
        if(xy.length>18){
            y-=xy[17]*h;
            c.save();
            c.rotate(xy[18],x,walking?y:y-h*.48f);
        }
        // Sprite source includes a small transparent margin below the shoes.
        float sole=walking&&frame>=54?.93f:.95f;
        bounds.set(x-half,y-h*sole,x+half,y+h*(1-sole));
        paint.setColor(Color.WHITE);
        c.drawBitmap(image,null,bounds,paint);
        if(xy.length>18)c.restore();
    }
}
