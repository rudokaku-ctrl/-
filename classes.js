// パーティクル
class Particle { 
    constructor(x, y, vx, vy, life, color) { 
        this.x=x; this.y=y; this.vx=vx; this.vy=vy; this.life=life; this.color=color; 
    } 
    update() { 
        this.x+=this.vx*game.timeScale; this.y+=this.vy*game.timeScale; 
        this.vx*=0.95; this.vy*=0.95; this.life-=0.03*game.timeScale; 
    } 
}

// クローン/デコイ
class Clone {
    constructor(x, y, owner, angle) {
        this.x = x; this.y = y; this.r = 40; this.mass = 40;
        this.vx = Math.cos(angle) * 15; this.vy = Math.sin(angle) * 15;
        this.owner = owner; 
        this.life = 300; 
        this.hitsLeft = 2; 
        this.warpCount = 3; 
        this.color = owner.type; this.vis = true;
        this.spks=[]; for(let i=0;i<30;i++) this.spks.push({x:0,y:0,z:0,sz:Math.random()*2+1});
        this.cracks=[];
    }
    update() {
        this.x += this.vx * game.timeScale; this.y += this.vy * game.timeScale;
        this.vx *= 0.85; this.vy *= 0.85; this.life -= 1 * game.timeScale;
        
        const spd = Math.sqrt(this.vx**2 + this.vy**2);
        if(spd>0.01) { const rs=(spd*game.timeScale)/this.r, ax=this.vy/spd, ay=-this.vx/spd; for(let s of this.spks){const r=rotate3D(s.x,s.y,s.z,ax,ay,0,rs);s.x=r.x;s.y=r.y;s.z=r.z;} }

        const lim = CONFIG.worldSize/2 - this.r;
        if(this.x < -lim){ this.x = -lim; this.vx *= -0.5; } if(this.x > lim){ this.x = lim; this.vx *= -0.5; }
        if(this.y < -lim){ this.y = -lim; this.vy *= -0.5; } if(this.y > lim){ this.y = lim; this.vy *= -0.5; }
    }
    draw(ctx) {
        ctx.save(); ctx.translate(this.x, this.y);
        
        const isMyDecoy = (this.owner.isP && battleMode !== 'EvE');
        ctx.globalAlpha = isMyDecoy ? 0.5 : 1.0; 

        let c = this.color===0?[0,170,255]:[255,68,68];
        if([2,3,4].includes(this.color)) c=[[255,170,0],[0,255,136],[204,0,255]][this.color-2];
        
        ctx.save(); ctx.translate(0,this.r*0.25); ctx.scale(1,0.6); let sg=ctx.createRadialGradient(0,0,10,0,0,50); sg.addColorStop(0,`rgba(${c[0]},${c[1]},${c[2]},0.4)`); sg.addColorStop(1,'transparent'); ctx.fillStyle=sg; ctx.beginPath(); ctx.arc(0,0,50,0,6.28); ctx.fill(); ctx.restore();
        ctx.beginPath(); ctx.arc(0,0,this.r,0,6.28); ctx.fillStyle=`rgba(${c[0]},${c[1]},${c[2]},0.2)`; ctx.fill();
        this.spks.sort((a,b)=>a.z-b.z); for(let s of this.spks){ let a=(s.z+40)/80*0.8+0.2; ctx.fillStyle=`rgba(${c[0]+50},${c[1]+50},${c[2]+50},${a})`; ctx.beginPath(); ctx.arc(s.x,s.y,s.sz,0,6.28); ctx.fill(); }
        let rg=ctx.createRadialGradient(0,0,25,0,0,40); rg.addColorStop(0.8,'transparent'); rg.addColorStop(1,'rgba(255,255,255,0.8)'); ctx.fillStyle=rg; ctx.beginPath(); ctx.arc(0,0,40,0,6.28); ctx.fill();
        
        ctx.restore(); ctx.globalAlpha = 1.0;
    }
}

// 竜巻ショット
class TornadoShot { 
    constructor(x, y, angle, owner) { 
        this.x = x; this.y = y; 
        this.vx = Math.cos(angle) * 28; this.vy = Math.sin(angle) * 28; 
        this.life = 100; this.owner = owner; this.angle = 0; this.size = 20; this.type = 'tornado'; this.variant = null;
        this.side = owner.side; this.hasHit = false;
    } 
    update() { 
        // 追尾機能（variant='homing'かつ未ヒット時）
        if(this.variant === 'homing' && !this.hasHit) {
            const target = (this.side === 0) ? game.enemy : game.player;
            if(target && target.vis) {
                const dx = target.x - this.x;
                const dy = target.y - this.y;
                const dist = Math.sqrt(dx*dx + dy*dy);
                if(dist > 0) {
                    const targetAngle = Math.atan2(dy, dx);
                    const currentAngle = Math.atan2(this.vy, this.vx);
                    let angleDiff = targetAngle - currentAngle;
                    // 角度を-π～πに正規化
                    while(angleDiff > Math.PI) angleDiff -= Math.PI * 2;
                    while(angleDiff < -Math.PI) angleDiff += Math.PI * 2;
                    // 強力な追尾（回転速度0.15rad/frame）
                    const turnRate = 0.15;
                    const turn = Math.sign(angleDiff) * Math.min(Math.abs(angleDiff), turnRate);
                    const newAngle = currentAngle + turn;
                    const speed = Math.sqrt(this.vx*this.vx + this.vy*this.vy);
                    this.vx = Math.cos(newAngle) * speed;
                    this.vy = Math.sin(newAngle) * speed;
                }
            }
        }
        this.x += this.vx; this.y += this.vy; this.life--; this.size = Math.min(this.size + 1.5, 120); this.angle += 0.4; 
        if(this.life%1===0) { 
            const r = Math.random() * this.size; const th = Math.random() * 6.28; 
            game.particles.push(new Particle(this.x + Math.cos(th)*r, this.y + Math.sin(th)*r, (Math.random()-0.5)*10, (Math.random()-0.5)*10, 0.5, 'cyan')); 
        } 
    } 
    draw(ctx) { 
        ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.angle); 
        ctx.beginPath(); ctx.arc(0,0,10,0,Math.PI*2); ctx.fillStyle='white'; ctx.fill(); 
        ctx.strokeStyle = 'rgba(100, 255, 255, 0.6)'; ctx.lineWidth = 4; 
        for(let i=0; i<6; i++) { ctx.rotate(1.0); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(this.size*0.5, this.size*0.5, this.size, 0); ctx.stroke(); } 
        ctx.restore(); 
    } 
}

// サンダーボルト落雷
class ThunderboltStrike {
    constructor(x, y, owner, delay) {
        this.x = x; this.y = y; this.owner = owner; this.side = owner.side;
        this.delay = delay; // 発射までの遅延
        this.timer = 0;
        this.state = 0; // 0:予告, 1:落雷中, 2:終了
        this.life = 60; // 落雷後の持続時間
        this.radius = 120; // 攻撃範囲を拡大
    }
    update() {
        this.timer++;
        if (this.state === 0) {
            // 予告フェーズ
            if (this.timer >= this.delay) {
                this.state = 1;
                this.strike();
            }
            // 予告エフェクト
            if (this.timer % 10 === 0) {
                for(let i=0; i<8; i++) {
                    const angle = (Math.PI * 2 / 8) * i;
                    game.particles.push(new Particle(
                        this.x + Math.cos(angle) * this.radius,
                        this.y + Math.sin(angle) * this.radius,
                        0, -2, 0.6, 'yellow'
                    ));
                }
            }
        } else if (this.state === 1) {
            this.life--;
            if (this.life <= 0) this.state = 2;
        }
    }
    strike() {
        // 落雷時の処理
        game.shake = 8;
        playSound('hit', 1.0);
        
        // 雷エフェクト
        for(let i=0; i<30; i++) {
            const angle = Math.random() * Math.PI * 2;
            const dist = Math.random() * this.radius;
            game.particles.push(new Particle(
                this.x + Math.cos(angle) * dist,
                this.y + Math.sin(angle) * dist,
                (Math.random()-0.5)*10, (Math.random()-0.5)*10,
                1.0, 'yellow'
            ));
        }
        
        // ダメージ判定
        const target = (this.side === 0) ? game.enemy : game.player;
        const dist = Math.sqrt((this.x - target.x)**2 + (this.y - target.y)**2);
        if (dist < this.radius + target.r) {
            target.hp -= 50; // 1発当50ダメージ
            target.st.stun = 30; // 0.5秒スタン
            createPt(target.x, target.y, 'yellow', 15);
            checkWin();
        }
    }
    draw(ctx) {
        if (this.state === 0) {
            // 予告マーカー
            const pulse = Math.sin(this.timer * 0.2) * 0.3 + 0.7;
            ctx.save();
            ctx.translate(this.x, this.y);
            
            // 外側の円
            ctx.beginPath();
            ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(255, 255, 0, ${0.5 * pulse})`;
            ctx.lineWidth = 3;
            ctx.stroke();
            
            // 内側の円
            ctx.beginPath();
            ctx.arc(0, 0, this.radius * 0.5, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 255, 0, ${0.2 * pulse})`;
            ctx.fill();
            
            // 中心の雷マーク
            ctx.fillStyle = `rgba(255, 255, 0, ${pulse})`;
            ctx.font = 'bold 30px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('⚡', 0, 0);
            
            ctx.restore();
        } else if (this.state === 1) {
            // 落雷後の光
            const alpha = this.life / 60;
            ctx.save();
            ctx.translate(this.x, this.y);
            
            let g = ctx.createRadialGradient(0, 0, 0, 0, 0, this.radius);
            g.addColorStop(0, `rgba(255, 255, 255, ${alpha * 0.8})`);
            g.addColorStop(0.5, `rgba(255, 255, 0, ${alpha * 0.4})`);
            g.addColorStop(1, 'transparent');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.restore();
        }
    }
}

// プロジェクタイル（弾）
class Projectile { 
    constructor(x, y, angle, owner, type) { 
        this.x = x; this.y = y; this.owner = owner; this.type = type; this.side = owner.side; 
        this.vx = Math.cos(angle); this.vy = Math.sin(angle); this.life = 120; this.angle = 0; this.size = 20; this.magnet = false; 
        if (type==='tornado') { this.vx*=28; this.vy*=28; this.size=20; } 
        else if (type==='black_hole') { 
            this.vx*=28; this.vy*=28; this.size=20; this.life=400; 
            this.bhState = 0; // 0:moving, 1:fixed
            this.bhTimer = 0;
            this.bhFixedTime = 0; // 固定後の経過時間
        } 
        else if (type==='cluster') { this.vx*=20; this.vy*=20; this.size=15; } 
        else if (type==='magnet') { this.vx*=25; this.vy*=25; this.size=15; this.magnet=true; } 
        else if (type==='spider') { this.vx*=20; this.vy*=20; this.size=15; } 
        else if (type==='mirage') { this.vx*=25; this.vy*=25; this.size=40; } 
    } 
    update() { 
        if (this.type==='mirage') { 
            this.x += this.vx * game.timeScale; this.y += this.vy * game.timeScale; this.angle += 0.2; this.life--; return; 
        } 
        
        if (this.type==='black_hole') {
            if (this.bhState === 0) {
                this.x += this.vx * game.timeScale; this.y += this.vy * game.timeScale;
                this.vx *= 0.96; this.vy *= 0.96;
                
                // フィールド外に出ないように壁で反射して減速
                const lim = CONFIG.worldSize/2 - this.size;
                if(this.x < -lim){ this.x = -lim; this.vx = Math.abs(this.vx) * 0.5; }
                if(this.x > lim){ this.x = lim; this.vx = -Math.abs(this.vx) * 0.5; }
                if(this.y < -lim){ this.y = -lim; this.vy = Math.abs(this.vy) * 0.5; }
                if(this.y > lim){ this.y = lim; this.vy = -Math.abs(this.vy) * 0.5; }
                
                if (Math.abs(this.vx) < 0.3 && Math.abs(this.vy) < 0.3) {
                    this.bhState = 1; this.vx = 0; this.vy = 0;
                    this.bhFixedTime = 0;
                }
            } else {
                this.bhFixedTime += game.timeScale;
                if (this.bhFixedTime >= 240) {
                    this.life = 0;
                    return;
                }
                // variant='giant'の場合はサイズ成長を継続（既に1.5倍されている）
                this.size += 1.2 * game.timeScale;
            }
            
            // 引き寄せ効果は固定後のみ
            this.angle += 0.1;
            if (this.bhState === 1) {
                const t = this.side===0 ? game.enemy : game.player; 
                const dx = this.x - t.x;
                const dy = this.y - t.y;
                const d = Math.sqrt(dx*dx + dy*dy);
                const pullRange = this.size + 400;
                if (d > 1 && d < pullRange) { 
                    // 正規化された向心・接線ベクトル
                    const rx = dx / d, ry = dy / d;
                    const tx = -ry, ty = rx;

                    // 基本引力（更に強化）
                    const base = this.bhState === 0 ? 0.00080 : (this.variant==='boost'?0.00220:0.00150);
                    const radial = (pullRange - d) * base * game.timeScale;

                    // 向心力適用
                    t.vx += rx * radial;
                    t.vy += ry * radial;

                    // コア内ロック（抜け出し不可）
                    const lockR = this.size * 0.7;
                    if (d < lockR) {
                        t.st.lockedByBlackHole = 8; // 継続更新
                        const v_r = t.vx * rx + t.vy * ry; // 外向き成分
                        if (v_r > 0) { // 外向きなら打ち消し＋わずかに反転
                            t.vx -= rx * (v_r * 1.2);
                            t.vy -= ry * (v_r * 1.2);
                        }
                        // 接線速度を弱めて逃げ回りを防止
                        const v_t = t.vx * tx + t.vy * ty;
                        t.vx -= v_t * 0.10;
                        t.vy -= v_t * 0.10;
                    }

                    // 最大速度制限（引き寄せ中のみ）
                    const sp = Math.sqrt(t.vx*t.vx + t.vy*t.vy);
                    const spMax = 32;
                    if (sp > spMax) { const sc = spMax / sp; t.vx *= sc; t.vy *= sc; }

                    // 引き寄せフラグ
                    t.st.pulledByBlackHole = 5;
                }
            }
            if(Math.random() < 0.3 && this.bhState === 1) { 
                const th=Math.random()*6.28; const r = this.size + Math.random()*50;
                game.particles.push(new Particle(this.x+Math.cos(th)*r, this.y+Math.sin(th)*r, -Math.cos(th)*4, -Math.sin(th)*4, 0.8, 'purple')); 
            }
            this.life -= 1 * game.timeScale;
            return;
        }

        this.x += this.vx * game.timeScale; this.y += this.vy * game.timeScale; this.life -= 1 * game.timeScale; this.angle += 0.4; 
        if (this.type==='tornado') { 
            this.size = Math.min(this.size + 1.5, 120); 
            if(Math.floor(this.life)%2===0) { const r=Math.random()*this.size, th=Math.random()*6.28; game.particles.push(new Particle(this.x+Math.cos(th)*r, this.y+Math.sin(th)*r, (Math.random()-.5)*10, (Math.random()-.5)*10, 0.5, 'cyan')); } 
        } 
        else if (this.magnet) { 
            const t = this.side===0 ? game.enemy : game.player; const d = Math.sqrt((this.x-t.x)**2+(this.y-t.y)**2); 
            if (d<300){ t.vx += (this.x-t.x)*0.003*game.timeScale; t.vy += (this.y-t.y)*0.003*game.timeScale; } 
        } 
    }
    draw(ctx) { 
        ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.angle); 
        if (this.type==='tornado') { 
            ctx.beginPath(); ctx.arc(0,0,10,0,6.28); ctx.fillStyle='white'; ctx.fill(); 
            ctx.strokeStyle = 'rgba(100,255,255,0.6)'; ctx.lineWidth = 4; 
            for(let i=0;i<6;i++){ ctx.rotate(1.0); ctx.beginPath(); ctx.moveTo(0,0); ctx.quadraticCurveTo(this.size*.5, this.size*.5, this.size, 0); ctx.stroke(); } 
        } 
        else if (this.type==='black_hole') { 
            if (this.bhState === 0) {
                // 発射中：シンプルな紫の弾
                ctx.save();
                ctx.translate(0, 0);
                const pulse = 1.0 + Math.sin(Date.now()*0.02)*0.15;
                let g = ctx.createRadialGradient(0,0,this.size*0.3, 0,0,this.size*pulse);
                g.addColorStop(0, 'rgba(100,0,180,1)');
                g.addColorStop(0.7, 'rgba(150,50,255,0.6)');
                g.addColorStop(1, 'rgba(150,50,255,0)');
                ctx.fillStyle = g;
                ctx.beginPath(); ctx.arc(0,0,this.size*pulse,0,6.28); ctx.fill();
                
                ctx.fillStyle='rgba(50,0,100,0.8)';
                ctx.beginPath(); ctx.arc(0,0,this.size*0.6,0,6.28); ctx.fill();
                ctx.restore();
            } else {
                // 固定後：ブラックホール演出（軽量化版）
                const isGiant = this.variant === 'giant';
                const now = Date.now();
                
                // 吸引ゾーン（giant時はパルス効果で強調）
                ctx.beginPath(); 
                ctx.arc(0, 0, this.size + (isGiant ? 30 : 15), 0, 6.28);
                const pulseAlpha = isGiant ? (0.25 + Math.sin(now * 0.005) * 0.1) : 0.2;
                ctx.fillStyle = isGiant ? `rgba(100, 20, 180, ${pulseAlpha})` : 'rgba(50, 0, 100, 0.15)';
                ctx.fill();
                ctx.strokeStyle = isGiant ? 'rgba(200, 100, 255, 0.6)' : 'rgba(150, 50, 255, 0.3)';
                ctx.lineWidth = isGiant ? 3 : 2;
                ctx.stroke();
                
                // 本体グラデーション
                let g = ctx.createRadialGradient(0, 0, this.size * 0.4, 0, 0, this.size * (isGiant ? 1.3 : 1.2));
                g.addColorStop(0, 'rgba(0, 0, 0, 1)');
                g.addColorStop(0.5, isGiant ? 'rgba(120, 20, 220, 0.8)' : 'rgba(80, 0, 180, 0.6)');
                g.addColorStop(1, 'rgba(150, 50, 255, 0)');
                ctx.fillStyle = g;
                ctx.beginPath(); 
                ctx.arc(0, 0, this.size * (isGiant ? 1.3 : 1.2), 0, 6.28);
                ctx.fill();
                
                // コア（黒い中心）
                ctx.fillStyle = 'black';
                ctx.beginPath();
                ctx.arc(0, 0, this.size * 0.6, 0, 6.28);
                ctx.fill();
                
                // リング（giant時は回転＆より目立つ）
                if(isGiant) {
                    ctx.save();
                    ctx.rotate(now * 0.001);
                    ctx.strokeStyle = 'rgba(200, 120, 255, 0.9)';
                    ctx.lineWidth = 4;
                    ctx.beginPath();
                    ctx.arc(0, 0, this.size * 0.85, 0, 6.28);
                    ctx.stroke();
                    ctx.restore();
                } else {
                    ctx.strokeStyle = 'rgba(150, 80, 255, 0.6)';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.arc(0, 0, this.size * 0.75, 0, 6.28);
                    ctx.stroke();
                }
            }
        } 
        else if (this.type==='mirage') { 
            ctx.globalAlpha=0.5; ctx.fillStyle='rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(0,0,this.size,0,6.28); ctx.fill(); 
        } 
        else { 
            ctx.fillStyle = this.type==='spider'?'white':(this.type==='magnet'?'gray':'orange'); 
            ctx.beginPath(); ctx.arc(0,0,this.size,0,6.28); ctx.fill(); 
        } 
        ctx.restore(); 
    } 
}

// スフィア（プレイヤーと敵）
class Sphere {
    constructor(x, y, type, isP, gears=[], side) {
        this.x=x; this.y=y; this.vx=0; this.vy=0; this.r=40; this.type=type; this.maxHp=1000; this.hp=this.maxHp; 
        this.isP=isP; this.side=side; 
        this.gears = new Set(gears); this.vis=true;
        this.mass = this.has('heavy_metal') ? 80 : 40; 
        this.st = { burn:0, burnHit:0, cnt:0, atk:false, wbst:false, nFire:false, nTornado:false, curve:0, guarding:false, stun:0, ghostCD:0, stealthIdle:0, isStealth:false, stealthLife:0, pulledByBlackHole:0, lockedByBlackHole:0, postUltWindow:0, ultVariant:null, lastUltimate:null, ultCores:0 };
        this.cooldowns = { type1:0, type2:0, type3:0 }; 
        this.throwSt = { active: false, target: null, t: 0, dir: 1, startAng: 0 };
        this.spks=[]; for(let i=0;i<30;i++) this.spks.push({x:0,y:0,z:0,sz:Math.random()*2+1});
        this.cracks=generateCracks(15, 38); this.trail = []; this.iceTrail = [];
        this.aimAngle = null; this.chargeVal = 0;
    }
    has(id){ return this.gears.has(id); }
    update() {
        if(!this.vis) return;
        if(isNaN(this.x) || isNaN(this.y)) { this.x=0; this.y=0; this.vx=0; this.vy=0; }
        
        if (!this.isP || battleMode === 'EvE') { updateAI(this, (this.side === 0) ? game.enemy : game.player); }

        if (this.has('stealth')) {
            let detected = false;
            if (this.st.isStealth) {
                const enemy = (this.side === 0) ? game.enemy : game.player;
                const dist = Math.sqrt((this.x - enemy.x)**2 + (this.y - enemy.y)**2);
                if (dist < this.r + 180) detected = true;
            }

            if (this.cooldowns.type2 > 0 || this.st.stun > 0 || detected) {
                this.st.stealthIdle = 0;
                if (this.st.isStealth) {
                    this.st.isStealth = false; this.cooldowns.type2 = 300; 
                    spawnSkillText("REVEAL", this.x, this.y-60, "gray");
                    if(detected) spawnSkillText("DETECTED!", this.x, this.y-100, "red");
                }
            } else {
                const isCharging = (this.isP) ? input.right.active : (this.ai && this.ai.state === 'charge');
                if (isCharging) {
                    this.st.stealthIdle = 0;
                } else {
                    if (!this.st.isStealth) {
                        this.st.stealthIdle++;
                        if (this.st.stealthIdle > 120) {
                            this.st.isStealth = true; this.st.stealthLife = 300; playSound('wind', 1.0); spawnSkillText("STEALTH", this.x, this.y-60, "gray");
                        }
                    } else {
                        this.st.stealthLife--;
                        if (this.st.stealthLife <= 0) { this.st.isStealth = false; this.cooldowns.type2 = 300; spawnSkillText("REVEAL", this.x, this.y-60, "gray"); }
                    }
                }
            }
        }

        if(this.st.wbst) { this.trail.push({x:this.x, y:this.y}); if(this.trail.length > 5) this.trail.shift(); } else { this.trail = []; }
        if(this.st.atk && this.has('ice_age')) { this.iceTrail.push({x:this.x, y:this.y, life:200}); }
        for(let i=this.iceTrail.length-1; i>=0; i--) { this.iceTrail[i].life -= 1*game.timeScale; if(this.iceTrail[i].life<=0) this.iceTrail.splice(i,1); }

        if(this.cooldowns.type2 > 0) this.cooldowns.type2 -= 1*game.timeScale;
        if(this.cooldowns.type3 > 0) this.cooldowns.type3 -= 1*game.timeScale;
        if(this.st.postUltWindow > 0) this.st.postUltWindow -= 1*game.timeScale;

        if (this.st.stun > 0) { this.st.stun -= 1*game.timeScale; this.vx *= 0.8; this.vy *= 0.8; return; }
        if (this.st.curve !== 0) { const c=Math.cos(this.st.curve*game.timeScale), s=Math.sin(this.st.curve*game.timeScale), nx=this.vx*c-this.vy*s, ny=this.vx*s+this.vy*c; this.vx=nx; this.vy=ny; this.st.curve*=0.96; if(Math.abs(this.st.curve)<0.001)this.st.curve=0; }

        if(this.st.burn>0){ this.hp -= 0.5 * game.timeScale; this.st.burn -= 1*game.timeScale; if(Math.floor(this.st.burn)%15===0) createPt(this.x,this.y,'orange',1); }
        if(this.st.cnt>0) this.st.cnt -= 1*game.timeScale;
        if(this.st.stop>0) this.st.stop -= 1*game.timeScale;
        if(this.st.ghostCD>0) this.st.ghostCD -= 1*game.timeScale;
        if(this.st.pulledByBlackHole>0) this.st.pulledByBlackHole -= 1*game.timeScale;
        if(this.st.lockedByBlackHole>0) this.st.lockedByBlackHole -= 1*game.timeScale;
        
        this.st.guarding = false;
        if (this.isP && this.has('guard_stance') && input.right.active && battleMode !== 'EvE') {
            const dx = input.right.cx - BTN.x; const dy = input.right.cy - BTN.y;
            const inputAng = Math.atan2(dy, dx);
            const toEnemyAng = Math.atan2(game.enemy.y - this.y, game.enemy.x - this.x);
            let diff = inputAng - toEnemyAng;
            while (diff <= -Math.PI) diff += Math.PI * 2; while (diff > Math.PI) diff -= Math.PI * 2;
            if (Math.abs(diff) > 2.2) this.st.guarding = true;
        }

        this.x += this.vx * game.timeScale; this.y += this.vy * game.timeScale;
        this.vx *= CONFIG.friction; this.vy *= CONFIG.friction;
        
        const spd = Math.sqrt(this.vx**2 + this.vy**2);
        if(spd>0.01) { const rs=(spd*game.timeScale)/this.r, ax=this.vy/spd, ay=-this.vx/spd; for(let s of this.spks){const r=rotate3D(s.x,s.y,s.z,ax,ay,0,rs);s.x=r.x;s.y=r.y;s.z=r.z;} for(let c of this.cracks){for(let p of c.p){const r=rotate3D(p.x,p.y,p.z,ax,ay,0,rs);p.x=r.x;p.y=r.y;p.z=r.z;}} }
        if (spd < 0.5 && this.st.nFire) { this.st.nFire = false; }

        const lim=CONFIG.worldSize/2-this.r; let hw=false;
        if(this.x<-lim){this.x=-lim;this.vx*=-0.5;hw=true;} if(this.x>lim){this.x=lim;this.vx*=-0.5;hw=true;}
        if(this.y<-lim){this.y=-lim;this.vy*=-0.5;hw=true;} if(this.y>lim){this.y=lim;this.vy*=-0.5;hw=true;}
        if(hw) {
            this.st.curve = 0; 
            let bounce = this.has('bunny_hop') ? 2.2 : (this.has('wall_bounce') ? 1.8 : 0);
            if(bounce > 0 && !this.st.wbst && spd > 1){ 
                this.vx *= bounce; this.vy *= bounce; this.st.wbst=true; 
                createPt(this.x,this.y,'#fff',10);
                if(this.isP && battleMode !== 'EvE') spawnSkillText(this.has('bunny_hop')?"BUNNY HOP":"WALL REFLECT", this.x, this.y-50, "cyan");
            }
            if(this.st.burn>0){ this.st.burnHit++; if(this.st.burnHit>=1) this.st.burn=0; }
            if(this.st.nFire) this.st.nFire = false;
        }
        if(spd<0.1) this.st.wbst=false;
    }
    draw(ctx) {
        if(!this.vis) return;
        
        if (this.st.isStealth) {
            if (this.isP && battleMode !== 'EvE') {
                ctx.globalAlpha = 0.3;
                ctx.beginPath(); ctx.arc(this.x, this.y, this.r+180, 0, Math.PI*2);
                ctx.strokeStyle = 'rgba(255, 50, 50, 0.5)'; ctx.lineWidth=2; ctx.setLineDash([5, 5]); ctx.stroke(); ctx.setLineDash([]);
                
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.r + 20, -Math.PI/2, -Math.PI/2 + (Math.PI*2 * (this.st.stealthLife/300)), false);
                ctx.strokeStyle = 'cyan'; ctx.lineWidth = 4; ctx.stroke();

                ctx.save(); ctx.translate(this.x, this.y); ctx.beginPath(); ctx.arc(0,0,this.r+8,0,6.28); ctx.strokeStyle='rgba(255,255,255,0.5)'; ctx.stroke(); ctx.restore();
            } else {
                return;
            }
        }

        if(this.iceTrail.length > 0) { ctx.beginPath(); ctx.lineWidth = 30; ctx.strokeStyle = 'rgba(150, 255, 255, 0.3)'; ctx.lineCap = 'round'; for(let i=0; i<this.iceTrail.length-1; i++) { ctx.moveTo(this.iceTrail[i].x, this.iceTrail[i].y); ctx.lineTo(this.iceTrail[i+1].x, this.iceTrail[i+1].y); } ctx.stroke(); }
        if(this.trail.length > 1) { for(let i=0; i<this.trail.length-1; i++){ ctx.beginPath(); ctx.moveTo(this.trail[i].x, this.trail[i].y); ctx.lineTo(this.trail[i+1].x, this.trail[i+1].y); ctx.strokeStyle = `rgba(255, 255, 255, ${i/this.trail.length * 0.8})`; ctx.lineWidth = this.r * (i/this.trail.length); ctx.lineCap='round'; ctx.stroke(); } }
        let c = this.type===0?[0,170,255]:[255,68,68];
        if([2,3,4].includes(this.type)) c=[[255,170,0],[0,255,136],[204,0,255]][this.type-2];
        if(this.st.burn>0) c=[255,100,0]; if(this.st.cnt>0) c=[200,200,255]; if(this.st.stun>0) c=[150,150,150];

        const isChargingFire = (this.isP && game.isRunning && input.right.active && this.has('fireball') && Math.abs(input.right.spinAmount*57.3) > 600);
        const isChargingMirage = (this.isP && game.isRunning && input.right.active && this.has('mirage') && Math.abs(input.right.spinAmount*57.3) > 360 && this.cooldowns.type2 <= 0);
        
        // 必殺チャージ演出
        let isChargingUltimate = false;
        let isUltimateReady = false;
        let ultimateRatio = 0;
        let ultimateType = null; // 必殺の種類を追跡
        if (this.isP && game.isRunning && (this.has('tornado') || this.has('black_hole') || this.has('thunderbolt'))) {
            if (input.right.ultimateReady) {
                isUltimateReady = true;
                if (this.has('tornado')) ultimateType = 'tornado';
                else if (this.has('black_hole')) ultimateType = 'black_hole';
                else if (this.has('thunderbolt')) ultimateType = 'thunderbolt';
            } else if (input.right.active) {
                const chargeTime = Date.now() - input.right.startTime;
                if (chargeTime > CONFIG.maxChargeTime) {
                    ultimateRatio = Math.min((chargeTime - CONFIG.maxChargeTime) / (CONFIG.ultimateChargeTime - CONFIG.maxChargeTime), 1.0);
                    if (ultimateRatio > 0) {
                        isChargingUltimate = true;
                        if (this.has('tornado')) ultimateType = 'tornado';
                        else if (this.has('black_hole')) ultimateType = 'black_hole';
                        else if (this.has('thunderbolt')) ultimateType = 'thunderbolt';
                    }
                }
            }
        }

        if(this.st.nFire || isChargingFire) {
            ctx.save(); ctx.translate(this.x,this.y); let ag=ctx.createRadialGradient(0,0,this.r,0,0,this.r*1.4); ag.addColorStop(0,'rgba(255,100,0,0.8)'); ag.addColorStop(1,'transparent'); ctx.fillStyle=ag; ctx.beginPath(); ctx.arc(0,0,this.r*1.4,0,6.28); ctx.fill(); ctx.restore();
        }

        // 必殺チャージ完了状態の表示
        if(isUltimateReady) {
            ctx.save(); ctx.translate(this.x, this.y);
            const pulse = 1.8 + Math.sin(Date.now() * 0.02) * 0.3;
            const rotation = Date.now() * 0.01;
            
            if (ultimateType === 'thunderbolt') {
                // サンダーボルト特殊：黄色い電子オーラ
                let ug = ctx.createRadialGradient(0, 0, this.r * 0.3, 0, 0, this.r * pulse);
                ug.addColorStop(0, 'rgba(255, 255, 0, 0.9)');
                ug.addColorStop(0.5, 'rgba(255, 255, 100, 0.5)');
                ug.addColorStop(1, 'transparent');
                ctx.fillStyle = ug;
                ctx.beginPath(); ctx.arc(0, 0, this.r * pulse, 0, Math.PI * 2); ctx.fill();
                
                // 高速回転する電子リング
                ctx.rotate(rotation);
                for(let i = 0; i < 8; i++) {
                    ctx.rotate(Math.PI / 4);
                    ctx.strokeStyle = `rgba(255, 255, 0, ${0.8 + Math.sin(Date.now() * 0.02) * 0.2})`;
                    ctx.lineWidth = 5;
                    ctx.shadowBlur = 20;
                    ctx.shadowColor = 'yellow';
                    ctx.beginPath();
                    ctx.arc(this.r * 0.8, 0, 12, 0, Math.PI * 2);
                    ctx.stroke();
                }
                ctx.shadowBlur = 0;
            } else {
                // Tornado、Black Hole用：金色のオーラ
                let ug = ctx.createRadialGradient(0, 0, this.r * 0.3, 0, 0, this.r * pulse);
                ug.addColorStop(0, 'rgba(255, 220, 0, 0.9)');
                ug.addColorStop(0.5, 'rgba(255, 170, 0, 0.5)');
                ug.addColorStop(1, 'transparent');
                ctx.fillStyle = ug;
                ctx.beginPath(); ctx.arc(0, 0, this.r * pulse, 0, Math.PI * 2); ctx.fill();
                
                // 高速回転するエネルギーリング
                ctx.rotate(rotation);
                for(let i = 0; i < 6; i++) {
                    ctx.rotate(Math.PI / 3);
                    ctx.strokeStyle = `rgba(255, 200, 0, ${0.8 + Math.sin(Date.now() * 0.02) * 0.2})`;
                    ctx.lineWidth = 5;
                    ctx.shadowBlur = 20;
                    ctx.shadowColor = '#ffaa00';
                    ctx.beginPath();
                    ctx.arc(this.r * 0.8, 0, 12, 0, Math.PI * 2);
                    ctx.stroke();
                }
                ctx.shadowBlur = 0;
            }
            ctx.restore();
        }
        else if(isChargingUltimate) {
            ctx.save(); ctx.translate(this.x, this.y);
            const pulse = 1.5 + Math.sin(Date.now() * 0.03) * 0.2 * ultimateRatio;
            const rotation = Date.now() * 0.005;
            
            if (ultimateType === 'thunderbolt') {
                // サンダーボルト特殊：黄色い電気を帯電
                let ug = ctx.createRadialGradient(0, 0, this.r * 0.5, 0, 0, this.r * pulse);
                ug.addColorStop(0, `rgba(255, 255, 0, ${0.6 * ultimateRatio})`);
                ug.addColorStop(0.7, `rgba(255, 200, 0, ${0.3 * ultimateRatio})`);
                ug.addColorStop(1, 'transparent');
                ctx.fillStyle = ug;
                ctx.beginPath(); ctx.arc(0, 0, this.r * pulse, 0, Math.PI * 2); ctx.fill();
                
                // 回転する電子リング
                ctx.rotate(rotation);
                for(let i = 0; i < 5; i++) {
                    ctx.rotate(Math.PI * 2 / 5);
                    ctx.strokeStyle = `rgba(255, 255, 0, ${ultimateRatio})`;
                    ctx.lineWidth = 3 * ultimateRatio;
                    ctx.shadowBlur = 10 * ultimateRatio;
                    ctx.shadowColor = 'yellow';
                    ctx.beginPath();
                    ctx.arc(this.r * 0.7, 0, 8 * ultimateRatio, 0, Math.PI * 2);
                    ctx.stroke();
                }
            } else {
                // Tornado、Black Hole用
                let ug = ctx.createRadialGradient(0, 0, this.r * 0.5, 0, 0, this.r * pulse);
                ug.addColorStop(0, `rgba(255, ${200 - ultimateRatio*100}, 0, ${0.6 * ultimateRatio})`);
                ug.addColorStop(0.7, `rgba(255, ${150 - ultimateRatio*50}, 0, ${0.3 * ultimateRatio})`);
                ug.addColorStop(1, 'transparent');
                ctx.fillStyle = ug;
                ctx.beginPath(); ctx.arc(0, 0, this.r * pulse, 0, Math.PI * 2); ctx.fill();
                
                // 回転するエネルギーリング
                ctx.rotate(rotation);
                for(let i = 0; i < 4; i++) {
                    ctx.rotate(Math.PI / 2);
                    ctx.strokeStyle = `rgba(255, ${200 - ultimateRatio*100}, 0, ${ultimateRatio})`;
                    ctx.lineWidth = 3 * ultimateRatio;
                    ctx.shadowBlur = 10 * ultimateRatio;
                    ctx.shadowColor = 'orange';
                    ctx.beginPath();
                    ctx.arc(this.r * 0.7, 0, 8 * ultimateRatio, 0, Math.PI * 2);
                    ctx.stroke();
                }
            }
            ctx.shadowBlur = 0;
            ctx.restore();
        }

        if(isChargingMirage) {
             ctx.save(); ctx.translate(this.x,this.y);
             const pulse = 1.4 + Math.sin(Date.now()*0.02)*0.1;
             let ag=ctx.createRadialGradient(0,0,this.r,0,0,this.r*pulse);
             ag.addColorStop(0,'rgba(150, 255, 255, 0.6)'); 
             ag.addColorStop(1,'transparent');
             ctx.fillStyle=ag;
             ctx.beginPath(); ctx.arc(0,0,this.r*pulse,0,6.28); ctx.fill();
             ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2;
             ctx.beginPath(); ctx.arc(5,0,this.r,0,6.28); ctx.stroke();
             ctx.beginPath(); ctx.arc(-5,0,this.r,0,6.28); ctx.stroke();
             ctx.restore();
        }

        if(this.st.nTornado && this.isP) {
            ctx.save(); ctx.translate(this.x,this.y); ctx.rotate(-Date.now()*0.02);
            for(let i=0; i<6; i++) { ctx.rotate(1.0); ctx.beginPath(); ctx.strokeStyle = `rgba(100, 255, 255, 0.8)`; ctx.lineWidth = 3; ctx.arc(50 + Math.sin(Date.now()*0.02)*10, 0, 20, 0, Math.PI); ctx.stroke(); } ctx.restore();
        }
        
        if(this.st.ghostCD<=0 && this.has('ghost_body') && this.hp > this.maxHp*0.9) {
            ctx.globalAlpha = 0.7 * (this.st.isStealth ? 0.3 : 1.0); ctx.save(); ctx.translate(this.x,this.y); ctx.beginPath(); ctx.arc(0,0,this.r+8,0,6.28); ctx.strokeStyle='rgba(255,255,255,0.5)'; ctx.stroke(); ctx.restore();
        } 

        if(this.st.guarding) {
            ctx.save(); ctx.translate(this.x,this.y); ctx.beginPath(); ctx.arc(0,0,this.r+12,0,6.28); ctx.strokeStyle = 'rgba(100, 255, 200, 0.7)'; ctx.lineWidth = 4; ctx.setLineDash([10, 10]); ctx.stroke(); ctx.fillStyle = 'rgba(100, 255, 200, 0.1)'; ctx.fill(); ctx.restore();
        }

        ctx.save(); ctx.translate(this.x,this.y);
        ctx.save(); ctx.translate(0,this.r*0.25); ctx.scale(1,0.6); let sg=ctx.createRadialGradient(0,0,10,0,0,50); sg.addColorStop(0,`rgba(${c[0]},${c[1]},${c[2]},0.4)`); sg.addColorStop(1,'transparent'); ctx.fillStyle=sg; ctx.beginPath(); ctx.arc(0,0,50,0,6.28); ctx.fill(); ctx.restore();
        ctx.beginPath(); ctx.arc(0,0,this.r,0,6.28); ctx.fillStyle=`rgba(${c[0]},${c[1]},${c[2]},0.2)`; ctx.fill();
        this.spks.sort((a,b)=>a.z-b.z); for(let s of this.spks){ let a=(s.z+40)/80*0.8+0.2; ctx.fillStyle=`rgba(${c[0]+50},${c[1]+50},${c[2]+50},${a})`; ctx.beginPath(); ctx.arc(s.x,s.y,s.sz,0,6.28); ctx.fill(); }
        const hpr = this.hp/this.maxHp; ctx.lineWidth=1.5;
        for(let cr of this.cracks) { if(hpr<cr.tr) { ctx.beginPath(); let st=false; for(let p of cr.p){ if(!st){ctx.moveTo(p.x,p.y);st=true;}else{ctx.lineTo(p.x,p.y);} } let az=cr.p[0].z, al=(az+40)/80*0.7+0.1; ctx.strokeStyle=`rgba(255,255,255,${al})`; ctx.stroke(); } }
        let rg=ctx.createRadialGradient(0,0,25,0,0,40); rg.addColorStop(0.8,'transparent'); rg.addColorStop(1,'rgba(255,255,255,0.8)'); ctx.fillStyle=rg; ctx.beginPath(); ctx.arc(0,0,40,0,6.28); ctx.fill();
        ctx.restore();
        ctx.globalAlpha = 1.0;
    }
}
