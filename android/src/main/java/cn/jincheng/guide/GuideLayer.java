package cn.jincheng.guide;

import android.app.ActivityManager;
import android.content.Context;
import android.graphics.*;
import android.view.View;

/** Ground projected arrow plus a camera-facing full-body sprite at the projected footpoint. */
final class GuideLayer extends View {
    static final int FOOT_X=14,FOOT_Y=15,HEIGHT=16,TURN=21,LIGHTS=22;
    static final int CAUTION=LIGHTS+9;
    private final Paint paint=new Paint(Paint.ANTI_ALIAS_FLAG|Paint.FILTER_BITMAP_FLAG);
    private final Path arrow=new Path();
    private final Path upcoming=new Path();
    private final RectF bounds=new RectF();
    private SpiritFrames frames;
    private final float density;
    private float[] xy;
    private int frame;
    private boolean aiming;
    private Path occlusion;
    private int character;
    private static final int[] CONTACT={477,475,478,478,478,478,479,479,476,474,478,478,478,478,482,482};
    private int lastGain=-1;
    private ColorFilter tint;
    GuideLayer(Context context,int index,boolean reduced){
        super(context);
        density=getResources().getDisplayMetrics().density;
        select(index,reduced);
    }
    void select(int index,boolean reduced){
        if(frames!=null)frames.close();
        character=index;
        Context context=getContext();
        boolean low=context.getSystemService(ActivityManager.class).isLowRamDevice();
        frames=new SpiritFrames(this,index,low||reduced);
        frames.frame(reduced?42:1);
    }
    void present(float[] xy,int frame,boolean aiming){
        present(xy,frame,aiming,null);
    }
    void present(float[] xy,int frame,boolean aiming,Path occlusion){
        this.occlusion=occlusion;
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
        int turn=(int)xy[TURN];
        // Warn immediately. On leaving the warning zone let the amber tint
        // settle in sync with the speed of the ground lights.
        float blend=turn!=0?1:xy.length>CAUTION?xy[CAUTION]:0;
        paint.setColor(Color.argb(237+Math.round(9*blend),8+Math.round(151*blend),
                133-Math.round(52*blend),113-Math.round(93*blend)));
        c.drawPath(arrow,paint);
        paint.setStyle(Paint.Style.STROKE);
        paint.setStrokeJoin(Paint.Join.ROUND);
        paint.setStrokeWidth(3*density);
        paint.setColor(Color.WHITE);
        c.drawPath(arrow,paint);
        paint.setStyle(Paint.Style.FILL);
        float shaft=(float)Math.hypot(xy[6]-xy[8],xy[7]-xy[9]);
        float radius=Math.min(4*density,shaft*.14f);
        for(int i=LIGHTS;i+2<Math.min(CAUTION,xy.length);i+=3){
            float strength=xy[i+2];
            if(strength<=0)continue;
            paint.setColor(Color.argb((int)(65*strength),255,245,184));
            c.drawCircle(xy[i],xy[i+1],radius*1.85f,paint);
            paint.setColor(Color.argb((int)(245*strength),255,255,229));
            c.drawCircle(xy[i],xy[i+1],radius,paint);
        }
        // A separate edge marker previews a turn without implying a crossing
        // at the ground arrow. A U-turn never borrows a right-turn marker.
        if(turn==2){
            float cx=getWidth()*.5f,cy=getHeight()*.235f,r=11*density;
            upcoming.rewind();
            upcoming.moveTo(cx+r,cy+r);
            upcoming.lineTo(cx+r,cy);
            bounds.set(cx-r,cy-r,cx+r,cy+r);
            upcoming.arcTo(bounds,0,-180);
            upcoming.lineTo(cx-r,cy+r);
            upcoming.lineTo(cx-r*1.6f,cy+r*.4f);
            upcoming.moveTo(cx-r,cy+r);
            upcoming.lineTo(cx-r*.4f,cy+r*.4f);
            paint.setStyle(Paint.Style.STROKE);
            paint.setStrokeCap(Paint.Cap.ROUND);
            paint.setColor(0xeb583521);paint.setStrokeWidth(8*density);
            c.drawPath(upcoming,paint);
            paint.setColor(0xffffdc88);paint.setStrokeWidth(4*density);
            c.drawPath(upcoming,paint);
        }else if(Math.abs(turn)==1){
            float sideX=turn<0?18*density:getWidth()-18*density;
            float midY=getHeight()*.44f;
            paint.setStyle(Paint.Style.STROKE);
            paint.setStrokeCap(Paint.Cap.ROUND);
            for(int i=0;i<2;i++){
                float end=sideX-turn*i*13*density;
                upcoming.rewind();
                upcoming.moveTo(end-turn*9*density,midY-12*density);
                upcoming.lineTo(end,midY);
                upcoming.lineTo(end-turn*9*density,midY+12*density);
                paint.setColor(0xeb583521);
                paint.setStrokeWidth(8*density);
                c.drawPath(upcoming,paint);
                paint.setColor(i==0?0xffffdc88:0xfffff4d1);
                paint.setStrokeWidth(4*density);
                c.drawPath(upcoming,paint);
            }
        }
        Bitmap image=frames.frame(frame);
        if(image==null)return;
        float x=xy[FOOT_X],y=xy[FOOT_Y],h=xy[HEIGHT],half=h*.375f;
        paint.setStyle(Paint.Style.FILL);
        // A higher hover casts a lighter, broader contact shadow.
        float flight=xy.length>18?xy[17]:0;
        boolean walking=xy.length>19&&xy[19]==1;
        radius=h*((walking?.112f:.15f)+.18f*flight);
        if(occlusion!=null){c.save();c.clipOutPath(occlusion);}
        for(int i=4;i>0;i--){
            float r=radius*(.45f+i*.22f);
            paint.setColor(Color.argb((int)(25-72*flight),26,40,37));
            c.drawOval(x-r,y-r*.16f,x+r,y+r*.16f,paint);
        }
        if(xy.length>18){
            y-=xy[17]*h;
            c.save();
            c.rotate(xy[18],x,walking?y:y-h*.48f);
        }
        // Sprite source includes a small transparent margin below the shoes.
        // Decode is asynchronous. Ground the pose actually on screen.
        int shown=frames.displayedPose();
        float sole=character==0?.9375f:walking?frames.contact():.95f;
        if(character==0&&shown>=54&&shown<70)sole=CONTACT[shown-54]/512f;
        bounds.set(x-half,y-h*sole,x+half,y+h*(1-sole));
        paint.setColor(Color.WHITE);
        int gain=Math.round(xy[20]*64);
        if(gain!=lastGain){
            float value=gain/64f;
            ColorMatrix matrix=new ColorMatrix();
            matrix.setScale(value,value,value,1);
            tint=new ColorMatrixColorFilter(matrix);
            lastGain=gain;
        }
        paint.setColorFilter(tint);
        c.drawBitmap(image,null,bounds,paint);
        paint.setColorFilter(null);
        if(xy.length>18)c.restore();
        if(occlusion!=null)c.restore();
    }
}
