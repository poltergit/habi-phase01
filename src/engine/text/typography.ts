import type { TextObject } from "@/engine/document/model";
export type TypographyPresetId = "player-number" | "varsity-outline" | "speedline" | "condensed-stack" | "outline-study" | "editorial-label";
export const TYPOGRAPHY_PRESETS = [
 {id:"player-number",name:"Player Number",description:"Bold centered numerals with a strong team outline"},
 {id:"varsity-outline",name:"Varsity Outline",description:"Classic collegiate lettering with a heavy border"},
 {id:"speedline",name:"Speedline",description:"Italic, high-energy lettering for motion-led graphics"},
 {id:"condensed-stack",name:"Condensed Stack",description:"Tight, dense display type for stacked wordmarks"},
 {id:"outline-study",name:"Outline Study",description:"Open lettering with no solid interior fill"},
 {id:"editorial-label",name:"Editorial Label",description:"Tracked utility type for small supporting details"},
] as const;
export function createTypographyPresetPatch(id:TypographyPresetId,current:TextObject){
 const base={fontFamily:"Arial, sans-serif",fontSize:current.fontSize,fontWeight:current.fontWeight,lineHeight:current.lineHeight,letterSpacing:current.letterSpacing,textAlign:current.textAlign,fill:current.fill,stroke:null as string|null,strokeWidth:0,fontStyle:"normal" as const,underline:false};
 switch(id){
 case "player-number":return {...base,fontFamily:"Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif",fontSize:Math.max(120,current.fontSize),fontWeight:900,lineHeight:0.9,letterSpacing:-2,textAlign:"center" as const,fill:"#f7f4e9",stroke:"#17263d",strokeWidth:5};
 case "varsity-outline":return {...base,fontFamily:"Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif",fontSize:Math.max(72,current.fontSize),fontWeight:900,lineHeight:0.95,letterSpacing:-1,fill:"#f7f4e9",stroke:"#17263d",strokeWidth:4};
 case "speedline":return {...base,fontFamily:"Arial Black, Arial, sans-serif",fontSize:Math.max(64,current.fontSize),fontWeight:900,letterSpacing:1.5,fill:"#f4c84a",stroke:"#17263d",strokeWidth:2,fontStyle:"italic" as const};
 case "condensed-stack":return {...base,fontFamily:"Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif",fontSize:Math.max(64,current.fontSize),fontWeight:900,lineHeight:0.82,letterSpacing:-2,textAlign:"center" as const,fill:"#f5f5f0"};
 case "outline-study":return {...base,fontFamily:"Arial, sans-serif",fontSize:Math.max(72,current.fontSize),fontWeight:800,letterSpacing:2,fill:"rgba(0,0,0,0)",stroke:"#e8e9ec",strokeWidth:3};
 case "editorial-label":return {...base,fontFamily:"Arial, sans-serif",fontSize:Math.max(24,Math.min(current.fontSize,48)),fontWeight:600,lineHeight:1.05,letterSpacing:4,textAlign:"left" as const,fill:"#c6d1f4"};
 }
}
