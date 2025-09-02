import { TILE, BIOME } from "./types.js";

export class Renderer {
  constructor(world, canvas){
    this.world = world;
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.zoom = Math.floor( Math.max(2, Math.min(6, Math.floor(canvas.width / world.size))) );
    this.offsetX=0; this.offsetY=0;
    this.showTemp=false; this.showMoist=false; this.showBiome=false; this.showBorders=true; this.showFps=false;
    this._fps=0; this._frames=0; this._last=performance.now();
    canvas.addEventListener("wheel",(e)=>{
      e.preventDefault();
      const delta = Math.sign(e.deltaY);
      this.zoom = Math.max(1, Math.min(16, this.zoom - delta));
    }, {passive:false});
    let dragging=false, lx=0, ly=0;
    canvas.addEventListener("mousedown", (e)=>{ dragging=true; lx=e.clientX; ly=e.clientY; });
    window.addEventListener("mouseup", ()=>dragging=false);
    window.addEventListener("mousemove",(e)=>{
      if(dragging){ this.offsetX += (e.clientX-lx)/this.zoom; this.offsetY += (e.clientY-ly)/this.zoom; lx=e.clientX; ly=e.clientY; }
    });
  }
  draw(entities, tribes){
    const W=this.world.size, Z=this.zoom;
    const viewW = Math.floor(this.canvas.width/Z), viewH = Math.floor(this.canvas.height/Z);
    const sx = Math.max(0, Math.min(W-viewW, Math.floor(this.offsetX)));
    const sy = Math.max(0, Math.min(W-viewH, Math.floor(this.offsetY)));
    const ctx=this.ctx;
    ctx.clearRect(0,0,this.canvas.width,this.canvas.height);

    const img = ctx.createImageData(viewW, viewH);
    const data = img.data;
    for(let y=0;y<viewH;y++){
      for(let x=0;x<viewW;x++){
        const wx=sx+x, wy=sy+y;
        const i=(y*viewW+x)*4;
        const t=this.world.tiles[this.world.idx(wx,wy)];
        let r=0,g=0,b=0;
        if(this.showTemp){
          const T = this.world.temp[this.world.idx(wx,wy)];
          // blue-cold to red-hot
          const v = Math.max(0, Math.min(1, (T+20)/80 ));
          r = v*255; g = (1-Math.abs(v-0.5)*2)*180; b=(1-v)*255;
        }else if(this.showMoist){
          const M = this.world.moist[this.world.idx(wx,wy)];
          const v=Math.max(0, Math.min(1, M/100)); r=30; g=v*255; b=200*v+20;
        }else if(this.showBiome){
          const bme=this.world.biome[this.world.idx(wx,wy)];
          [r,g,b]={
            0:[10,30,80], 1:[210,190,80], 2:[90,160,60], 3:[25,110,25], 4:[10,150,30],
            5:[40,140,160], 6:[230,200,80], 7:[200,220,230], 8:[220,220,230]
          }[bme] || [120,120,120];
        }else{
          if(t===0){ r=18; g=46; b=94; }
          else if(t===1){ r=194; g=178; b=128; }
          else if(t===2){ r=98; g=166; b=80; }
          else if(t===3){ r=38; g=102; b=44; }
          else if(t===4){ r=120; g=120; b=140; }
          else if(t===5){ r=230; g=235; b=240; }
          else if(t===6){ r=80; g=70; b=60; }
        }
        data[i]=r; data[i+1]=g; data[i+2]=b; data[i+3]=255;
      }
    }
    const tmp = document.createElement("canvas");
    tmp.width=viewW; tmp.height=viewH;
    tmp.getContext("2d").putImageData(img,0,0);
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(tmp,0,0,this.canvas.width,this.canvas.height);

    // draw borders and villages
    if(this.showBorders){
      ctx.save();
      ctx.strokeStyle="rgba(255,255,255,.2)";
      ctx.lineWidth=1;
      for(const t of tribes){
        for(const v of t.villages){
          ctx.fillStyle=t.color;
          ctx.beginPath(); ctx.arc( (v.x-sx)*Z, (v.y-sy)*Z, 4, 0, Math.PI*2 ); ctx.fill();
          ctx.strokeText(t.name, (v.x-sx)*Z+6,(v.y-sy)*Z-6);
        }
      }
      ctx.restore();
    }
    // draw entities
    for(const e of entities){
      ctx.save();
      ctx.translate((e.x-sx)*Z, (e.y-sy)*Z);
      if(e.type===1){ ctx.fillStyle="#d8f7c5"; }
      else if(e.type===2){ ctx.fillStyle="#ffc1c1"; }
      else if(e.type===3){ ctx.fillStyle="#cfe0ff"; }
      else if(e.type===4){ ctx.fillStyle="#ff6b00"; }
      else if(e.type===5){ ctx.fillStyle="#dddddd"; }
      else { ctx.fillStyle="#fff"; }
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }

    // fps
    this._frames++;
    const now=performance.now();
    if(now-this._last>1000){ this._fps=this._frames; this._frames=0; this._last=now; }
    if(this.showFps){
      ctx.fillStyle="rgba(0,0,0,.5)";
      ctx.fillRect(8,8,60,20);
      ctx.fillStyle="#fff";
      ctx.fillText(this._fps+" fps", 14,22);
    }
  }
}
