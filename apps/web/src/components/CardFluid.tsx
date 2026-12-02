// The user's explicitly selected inspection effect is a native animated image.
// A single cacheable resource supplies all cards. It cannot be frozen by a
// stopped JS frame loop, failed WebGL context, or IntersectionObserver.
export function CardFluid(){
 return <img className="sl-fluid-canvas" src={import.meta.env.BASE_URL+'card-water-v3.png'} alt="" aria-hidden="true" draggable={false}/>;
}
