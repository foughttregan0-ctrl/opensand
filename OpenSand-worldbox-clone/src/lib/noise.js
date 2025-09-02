// Simple deterministic value noise + fractal Brownian motion (fbm)
export class RNG {
  constructor(seed) {
    this.x = hash(seed ?? Math.random().toString());
  }
  next() {
    // xorshift32
    let x = this.x | 0;
    x ^= x << 13; x ^= x >> 17; x ^= x << 5;
    this.x = x;
    return ((x >>> 0) / 4294967295);
  }
  range(a,b){ return a + this.next()*(b-a); }
  int(a,b){ return Math.floor(this.range(a,b+1)); }
}
function hash(str){
  let h = 2166136261;
  for (let i=0;i<str.length;i++){ h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0 || 1;
}
export class ValueNoise {
  constructor(seed=12345){ this.rng = new RNG(seed.toString()); this.grad = new Map(); }
  _key(ix,iy){ return (ix<<16) ^ (iy & 0xffff); }
  _rand(ix,iy){
    const k = this._key(ix,iy);
    if(!this.grad.has(k)){
      this.grad.set(k, this.rng.next()*2-1);
    }
    return this.grad.get(k);
  }
  sample(x,y){
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x-ix, fy = y-iy;
    const v00 = this._rand(ix,iy);
    const v10 = this._rand(ix+1,iy);
    const v01 = this._rand(ix,iy+1);
    const v11 = this._rand(ix+1,iy+1);
    const sx = fx*fx*(3-2*fx);
    const sy = fy*fy*(3-2*fy);
    const a = v00*(1-sx)+v10*sx;
    const b = v01*(1-sx)+v11*sx;
    return a*(1-sy)+b*sy;
  }
  fbm(x,y,octaves=4, lac=2, gain=0.5, scale=0.02){
    let amp=1, freq=1, sum=0, norm=0;
    for(let i=0;i<octaves;i++){
      sum += amp * this.sample(x*scale*freq, y*scale*freq);
      norm += amp;
      amp *= gain; freq *= lac;
    }
    return sum/norm;
  }
}
