export class Input {
  constructor(canvas){
    this.canvas=canvas;
    this.mouse={x:0,y:0,down:false};
    canvas.addEventListener("mousedown", ()=>this.mouse.down=true);
    window.addEventListener("mouseup", ()=>this.mouse.down=false);
    canvas.addEventListener("mousemove",(e)=>{
      const rect=canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX-rect.left)/rect.width * canvas.width;
      this.mouse.y = (e.clientY-rect.top)/rect.height * canvas.height;
    });
  }
}
