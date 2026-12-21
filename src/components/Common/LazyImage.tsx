import type { ImgHTMLAttributes } from "react";

/** Native lazy loading preserves image alternative text when an image fails. */
type Props=ImgHTMLAttributes<HTMLImageElement> & {src:string;alt:string;fallbackSrc?:string};
export default function LazyImage({src,alt,fallbackSrc,onError,...props}:Props){
  return <img {...props} src={src} alt={alt} loading={props.loading??"lazy"} decoding={props.decoding??"async"}
    onError={event=>{
      onError?.(event);
      const img=event.currentTarget;
      if(fallbackSrc && img.getAttribute("src")!==fallbackSrc){
        img.src=fallbackSrc;
      }
    }}/>;
}
