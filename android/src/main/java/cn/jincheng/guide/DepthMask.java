package cn.jincheng.guide;

import android.graphics.Path;
import android.media.Image;
import com.google.ar.core.Coordinates2d;
import com.google.ar.core.Frame;
import com.google.ar.core.exceptions.NotYetAvailableException;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;

/** Only the billboard is occluded. Do not hide directional cues behind passing objects. */
final class DepthMask {
    private static final int COLS=48, ROWS=64;
    static Path read(Frame frame,float[] xy,float near,float top){
        try(Image depth=frame.acquireDepthImage16Bits()){
            Image.Plane plane=depth.getPlanes()[0];
            ByteBuffer bytes=plane.getBuffer().order(ByteOrder.LITTLE_ENDIAN);
            int stride=plane.getRowStride(),pixel=plane.getPixelStride();
            int w=depth.getWidth(),h=depth.getHeight();
            float size=xy[16],unit=size/ROWS;
            // Use the display-oriented view to account for crop and sensor rotation.
            float left=xy[14]-.375f*size,y0=xy[15]-(1+xy[17])*size;
            float[] corners={left,y0,left+.75f*size,y0,left,y0+size};
            float[] uv=new float[6];
            frame.transformCoordinates2d(Coordinates2d.VIEW,corners,Coordinates2d.TEXTURE_NORMALIZED,uv);
            Path mask=null;
            for(int j=0;j<ROWS;j++){
                float v=(j+.5f)/ROWS;
                float z=near+(top-near)*(1-v+xy[17]);
                int start=-1;
                for(int i=0;i<=COLS;i++){
                    float u=(i+.5f)/COLS;
                    float x=uv[0]+u*(uv[2]-uv[0])+v*(uv[4]-uv[0]);
                    float y=uv[1]+u*(uv[3]-uv[1])+v*(uv[5]-uv[1]);
                    boolean hidden=i<COLS&&x>=0&&x<1&&y>=0&&y<1&&GuideMotion.foreground(
                        bytes.getShort((int)(x*w)*pixel+(int)(y*h)*stride)&65535,z);
                    if(hidden&&start<0)start=i;
                    if(!hidden&&start>=0){
                        if(mask==null)mask=new Path();
                        mask.addRect(left+start*unit,y0+j*unit,left+i*unit,y0+(j+1)*unit,Path.Direction.CW);
                        start=-1;
                    }
                }
            }
            return mask;
        }catch(NotYetAvailableException|RuntimeException unavailable){
            // ARCore does not provide a reliable depth image on every frame.
            return null;
        }
    }
}
