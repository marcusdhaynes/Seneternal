package com.somniel.qa;
import android.app.Activity;
import android.app.Instrumentation;
import android.app.UiAutomation;
import android.graphics.Rect;
import android.os.Bundle;
import android.util.Base64;
import android.util.Xml;
import android.view.accessibility.AccessibilityNodeInfo;
import java.io.StringWriter;
import java.nio.charset.StandardCharsets;
import org.xmlpull.v1.XmlSerializer;

/** Test-only instrumentation: read the actual active accessibility tree, never modify app state. */
public class DumpInstrumentation extends Instrumentation {
  @Override public void onCreate(Bundle arguments) { super.onCreate(arguments); start(); }
  private static String value(CharSequence x){return x==null?"":x.toString();}
  private static void node(XmlSerializer x, AccessibilityNodeInfo n,int depth,int[] count)throws Exception{
    if(n==null||depth>100||count[0]++>8000)return;
    Rect b=new Rect();n.getBoundsInScreen(b);
    x.startTag(null,"node");
    x.attribute(null,"package",value(n.getPackageName()));
    x.attribute(null,"class",value(n.getClassName()));
    x.attribute(null,"text",value(n.getText()));
    x.attribute(null,"content-desc",value(n.getContentDescription()));
    x.attribute(null,"enabled",Boolean.toString(n.isEnabled()));
    x.attribute(null,"visible",Boolean.toString(n.isVisibleToUser()));
    x.attribute(null,"bounds","["+b.left+","+b.top+"]["+b.right+","+b.bottom+"]");
    for(int i=0;i<n.getChildCount();i++){AccessibilityNodeInfo child=n.getChild(i);if(child!=null){try{node(x,child,depth+1,count);}finally{child.recycle();}}}
    x.endTag(null,"node");
  }
  @Override public void onStart(){
    Bundle result=new Bundle();
    try{
      UiAutomation ui=getUiAutomation(UiAutomation.FLAG_DONT_SUPPRESS_ACCESSIBILITY_SERVICES);
      AccessibilityNodeInfo root=ui.getRootInActiveWindow();
      if(root==null)throw new IllegalStateException("No active accessibility root");
      StringWriter w=new StringWriter(); XmlSerializer x=Xml.newSerializer();x.setOutput(w);
      x.startDocument("UTF-8",true);x.startTag(null,"hierarchy");
      try{node(x,root,0,new int[]{0});}finally{root.recycle();}
      x.endTag(null,"hierarchy");x.endDocument();x.flush();
      java.io.ByteArrayOutputStream bytes=new java.io.ByteArrayOutputStream();
      try(java.util.zip.GZIPOutputStream gzip=new java.util.zip.GZIPOutputStream(bytes)){gzip.write(w.toString().getBytes(StandardCharsets.UTF_8));}
      result.putString("qa_xml_gzip",Base64.encodeToString(bytes.toByteArray(),Base64.NO_WRAP));
      finish(Activity.RESULT_OK,result);
    }catch(Exception e){result.putString("qa_error",e.toString());finish(Activity.RESULT_CANCELED,result);}
  }
}