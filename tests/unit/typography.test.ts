import { describe,expect,it } from "vitest";
import { createTypographyPresetPatch } from "@/engine/text/typography";
import type { TextObject } from "@/engine/document/model";
const sample:TextObject={id:"t",layerId:"l",name:"Number",type:"text",x:0,y:0,width:500,height:240,rotation:0,opacity:1,visible:true,locked:false,text:"42",fontFamily:"Arial",fontSize:72,fontWeight:400,lineHeight:1.16,letterSpacing:0,textAlign:"left",fill:"#fff",stroke:null,strokeWidth:0,fontStyle:"normal",underline:false};
describe("typography composition",()=>{
 it("builds editable player number styles",()=>expect(createTypographyPresetPatch("player-number",sample)).toMatchObject({fontSize:120,fontWeight:900,textAlign:"center",stroke:"#17263d",strokeWidth:5}));
 it("builds distinct condensed, italic, and outline-only styles",()=>{expect(createTypographyPresetPatch("condensed-stack",sample).lineHeight).toBe(0.82);expect(createTypographyPresetPatch("speedline",sample).fontStyle).toBe("italic");expect(createTypographyPresetPatch("outline-study",sample).fill).toBe("rgba(0,0,0,0)");});
});
