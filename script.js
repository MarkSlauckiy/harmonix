// ==================== ИНИЦИАЛИЗАЦИЯ ====================
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d', { alpha: false, antialias: true });
const resonanceFill = document.getElementById('resonanceFill');
const scoreDisplay = document.getElementById('scoreDisplay');
const dimensionIndicator = document.getElementById('dimensionIndicator');
const messageCenter = document.getElementById('messageCenter');
const progressFill = document.getElementById('progressFill');
const levelBadge = document.getElementById('levelBadge');
const comboCounter = document.getElementById('comboCounter');

// ==================== РАЗМЕРЫ ====================
let w, h;
function resizeCanvas() {
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w;
    canvas.height = h;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// ==================== ПЕРЕМЕННЫЕ СОСТОЯНИЯ ====================
let gamePaused = false;

// ==================== ТИПЫ ЧАСТИЦ ====================
const ParticleType = {
    QUANTUM: { 
        name: 'quantum', 
        color: '#00ffaa', 
        baseScore: 10, 
        resonanceEffect: 2 
    },
    DISTORTION: { 
        name: 'distortion', 
        color: '#ff3366', 
        baseScore: -15, 
        resonanceEffect: -5 
    },
    HARMONIZER: { 
        name: 'harmonizer', 
        color: '#ffaa00', 
        baseScore: 50, 
        resonanceEffect: 10 
    }
};

// ==================== КЛАСС КУРСОРА ====================
class OptimizedCursor {
    constructor() {
        this.x = w / 2;
        this.y = h / 2;
        this.targetX = this.x;
        this.targetY = this.y;
        this.radius = 50;
        this.pulse = 0;
        this.trail = [];
        this.maxTrail = 8;
        this.glowIntensity = 1;
        this.hitEffect = 0;
        this.hitColor = '#00ffaa';
        
        this.createElements();
    }
    
    createElements() {
        this.outer = document.createElement('div');
        this.outer.className = 'cursor-outer';
        document.body.appendChild(this.outer);
        
        this.inner = document.createElement('div');
        this.inner.className = 'cursor-inner';
        document.body.appendChild(this.inner);
        
        for (let i = 0; i < this.maxTrail; i++) {
            const trail = document.createElement('div');
            trail.className = 'cursor-trail';
            trail.style.opacity = (0.4 - (i * 0.04)).toString();
            document.body.appendChild(trail);
            this.trail.push({ x: this.x, y: this.y, element: trail });
        }
    }
    
    addHitEffect(color) {
        this.hitEffect = 1;
        this.hitColor = color;
        
        // Создаем кольцо удара
        const ring = document.createElement('div');
        ring.style.position = 'fixed';
        ring.style.left = this.x + 'px';
        ring.style.top = this.y + 'px';
        ring.style.width = '100px';
        ring.style.height = '100px';
        ring.style.border = `3px solid ${color}`;
        ring.style.borderRadius = '50%';
        ring.style.transform = 'translate(-50%, -50%)';
        ring.style.pointerEvents = 'none';
        ring.style.zIndex = '10001';
        ring.style.boxShadow = `0 0 50px ${color}`;
        ring.style.animation = 'hitRing 0.5s forwards';
        document.body.appendChild(ring);
        
        setTimeout(() => ring.remove(), 500);
    }
    
    update(mouseX, mouseY, resonance, combo, attracting = false) {
        if (mouseX !== undefined && mouseY !== undefined) {
            this.targetX = mouseX;
            this.targetY = mouseY;
        }
        
        // Плавное движение
        this.x += (this.targetX - this.x) * 0.25;
        this.y += (this.targetY - this.y) * 0.25;
        
        // Пульсация
        this.pulse += 0.1;
        const pulseScale = 1 + Math.sin(this.pulse) * 0.05;
        
        // Эффект притягивания
        if (attracting) {
            this.glowIntensity += (2 - this.glowIntensity) * 0.1;
        } else {
            this.glowIntensity += (1 - this.glowIntensity) * 0.1;
        }
        
        // Эффект попадания
        if (this.hitEffect > 0) {
            this.hitEffect -= 0.05;
        }
        
        // Радиус
        const baseRadius = 40 + resonance * 0.5;
        const comboBonus = Math.min(combo, 5) * 2;
        const hitBonus = this.hitEffect * 30;
        
        this.outer.style.width = ((baseRadius + comboBonus + hitBonus) * pulseScale) + 'px';
        this.outer.style.height = ((baseRadius + comboBonus + hitBonus) * pulseScale) + 'px';
        
        // Цвет
        let borderColor, glowColor;
        if (this.hitEffect > 0) {
            borderColor = this.hitColor;
            glowColor = this.hitColor;
        } else if (attracting) {
            borderColor = '#00ffaa';
            glowColor = '#00ffaa';
        } else if (combo >= 10) {
            borderColor = '#ffaa00';
            glowColor = '#ffaa00';
        } else if (resonance > 70) {
            borderColor = '#00ffaa';
            glowColor = '#00ffaa';
        } else if (resonance < 30) {
            borderColor = '#ff3366';
            glowColor = '#ff3366';
        } else {
            borderColor = '#00ffaa';
            glowColor = '#00ffaa';
        }
        
        this.outer.style.borderColor = borderColor;
        this.outer.style.boxShadow = `0 0 ${40 * this.glowIntensity}px ${glowColor}`;
        
        // Позиционирование
        this.outer.style.left = this.x + 'px';
        this.outer.style.top = this.y + 'px';
        this.inner.style.left = this.x + 'px';
        this.inner.style.top = this.y + 'px';
        this.inner.style.backgroundColor = borderColor;
        this.inner.style.boxShadow = `0 0 30px ${borderColor}`;
        
        // Трейл
        this.trail.unshift({ x: this.x, y: this.y, element: this.trail[0].element });
        this.trail.pop();
        
        this.trail.forEach((pos, index) => {
            if (pos.element) {
                pos.element.style.left = pos.x + 'px';
                pos.element.style.top = pos.y + 'px';
                pos.element.style.opacity = ((0.4 - (index * 0.04)) * this.glowIntensity).toString();
                pos.element.style.background = borderColor;
                pos.element.style.boxShadow = `0 0 15px ${borderColor}`;
            }
        });
    }
}

// ==================== КЛАСС ЭФФЕКТОВ ====================
class EffectManager {
    constructor() {
        this.effects = [];
        this.pullEffects = [];
        this.hitEffects = [];
    }
    
    createPullEffect(x, y, targetX, targetY, color) {
        this.pullEffects.push({
            x, y,
            targetX, targetY,
            color,
            progress: 0,
            life: 1
        });
    }
    
    createHitEffect(x, y, color, value) {
        this.hitEffects.push({
            x, y,
            color,
            value,
            life: 1,
            angle: random(0, Math.PI * 2),
            speed: random(1, 3)
        });
        
        // Создаем несколько маленьких частиц
        for (let i = 0; i < 5; i++) {
            this.effects.push({
                x, y,
                vx: Math.cos(i * 1.2) * random(2, 5),
                vy: Math.sin(i * 1.2) * random(2, 5),
                color,
                size: random(2, 5),
                life: 1,
                type: 'spark'
            });
        }
    }
    
    createAttractionLines(x, y, particles, particleType) {
        particles.forEach(p => {
            if (p.type !== particleType.QUANTUM) return;
            
            const dx = p.x - x;
            const dy = p.y - y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const maxDist = 300;
            
            if (dist < maxDist && Math.random() < 0.1) {
                this.effects.push({
                    x1: p.x, y1: p.y,
                    x2: x, y2: y,
                    color: p.type.color,
                    life: 0.3,
                    type: 'attractionLine'
                });
            }
        });
    }
    
    update() {
        // Линии притяжения
        this.pullEffects = this.pullEffects.filter(e => {
            e.progress += 0.05;
            e.life -= 0.02;
            return e.life > 0;
        });
        
        // Эффекты попадания
        this.hitEffects = this.hitEffects.filter(e => {
            e.life -= 0.02;
            e.x += Math.cos(e.angle) * e.speed;
            e.y += Math.sin(e.angle) * e.speed;
            return e.life > 0;
        });
        
        // Частицы
        this.effects = this.effects.filter(e => {
            if (e.type === 'spark') {
                e.x += e.vx;
                e.y += e.vy;
                e.vy += 0.1;
                e.life -= 0.02;
            } else if (e.type === 'attractionLine') {
                e.life -= 0.02;
            }
            return e.life > 0;
        });
    }
    
    draw(ctx) {
        // Рисуем линии притяжения
        this.pullEffects.forEach(e => {
            const progress = e.progress;
            const currentX = e.x + (e.targetX - e.x) * progress;
            const currentY = e.y + (e.targetY - e.y) * progress;
            
            ctx.beginPath();
            ctx.moveTo(e.x, e.y);
            ctx.lineTo(currentX, currentY);
            ctx.strokeStyle = e.color + Math.floor(e.life * 255).toString(16).padStart(2, '0');
            ctx.lineWidth = 2 * e.life;
            ctx.shadowColor = e.color;
            ctx.shadowBlur = 10;
            ctx.stroke();
        });
        
        // Рисуем цифры попаданий
        this.hitEffects.forEach(e => {
            ctx.font = `bold ${20 * e.life}px 'Courier New'`;
            ctx.fillStyle = e.color + Math.floor(e.life * 255).toString(16).padStart(2, '0');
            ctx.shadowColor = e.color;
            ctx.shadowBlur = 20;
            ctx.fillText(e.value.toString(), e.x, e.y);
        });
        
        // Рисуем искры
        this.effects.forEach(e => {
            if (e.type === 'spark') {
                ctx.beginPath();
                ctx.arc(e.x, e.y, e.size * e.life, 0, Math.PI * 2);
                ctx.fillStyle = e.color + Math.floor(e.life * 255).toString(16).padStart(2, '0');
                ctx.shadowColor = e.color;
                ctx.shadowBlur = 10;
                ctx.fill();
            } else if (e.type === 'attractionLine') {
                ctx.beginPath();
                ctx.moveTo(e.x1, e.y1);
                ctx.lineTo(e.x2, e.y2);
                ctx.strokeStyle = e.color + Math.floor(e.life * 100).toString(16).padStart(2, '0');
                ctx.lineWidth = 1;
                ctx.shadowBlur = 5;
                ctx.stroke();
            }
        });
        
        ctx.shadowBlur = 0;
    }
}

// ==================== СОСТОЯНИЕ ИГРЫ ====================
let gameState = {
    resonance: 75,
    score: 0,
    level: 1,
    dimension: 1,
    combo: 1,
    comboTimeout: null,
    particles: [],
    achievements: [],
    nextLevelScore: 1000,
    attracting: false
};

// Позиция мыши
let mouseX = w / 2, mouseY = h / 2;
let mouseInside = true;

// ==================== ИНИЦИАЛИЗАЦИЯ КЛАССОВ ====================
const cursor = new OptimizedCursor();
const effects = new EffectManager();

// ==================== МОДАЛЬНОЕ ОКНО ====================
const helpButton = document.getElementById('helpButton');
const modalOverlay = document.getElementById('modalOverlay');
const modalClose = document.getElementById('modalClose');

if (helpButton) {
    helpButton.addEventListener('click', () => {
        modalOverlay.classList.add('active');
        gamePaused = true;
    });
}

if (modalClose) {
    modalClose.addEventListener('click', () => {
        modalOverlay.classList.remove('active');
        gamePaused = false;
    });
}

if (modalOverlay) {
    modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) {
            modalOverlay.classList.remove('active');
            gamePaused = false;
        }
    });
}

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalOverlay && modalOverlay.classList.contains('active')) {
        modalOverlay.classList.remove('active');
        gamePaused = false;
    }
});

// Добавляем CSS анимации
const style = document.createElement('style');
style.textContent = `
    @keyframes hitRing {
        0% { width: 0px; height: 0px; opacity: 1; }
        100% { width: 200px; height: 200px; opacity: 0; }
    }
    
    @keyframes comboPulse {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.3); }
    }
`;
document.head.appendChild(style);

// ==================== ОБРАБОТЧИКИ МЫШИ ====================
document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    mouseInside = true;
});

document.addEventListener('mouseleave', () => {
    mouseInside = false;
});

document.addEventListener('mouseenter', () => {
    mouseInside = true;
});

// ==================== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ====================
function random(min, max) {
    return Math.random() * (max - min) + min;
}

function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

function showMessage(text, type = 'quantum') {
    const msg = document.createElement('div');
    msg.className = `message ${type}`;
    msg.textContent = text;
    messageCenter.appendChild(msg);
    
    setTimeout(() => msg.remove(), 2500);
}

function updateUI() {
    resonanceFill.style.width = gameState.resonance + '%';
    scoreDisplay.textContent = gameState.score.toString();
    levelBadge.textContent = `УРОВЕНЬ ${gameState.level}`;
    comboCounter.textContent = `x${gameState.combo}`;
    
    const progress = (gameState.score % gameState.nextLevelScore) / gameState.nextLevelScore * 100;
    progressFill.style.width = progress + '%';
    
    let dimensionText = '';
    switch(gameState.dimension) {
        case 1: dimensionText = 'ИЗМЕРЕНИЕ I'; break;
        case 2: dimensionText = 'ИЗМЕРЕНИЕ II'; break;
        case 3: dimensionText = 'ИЗМЕРЕНИЕ III'; break;
        case 4: dimensionText = 'ИЗМЕРЕНИЕ IV'; break;
        case 5: dimensionText = 'ИЗМЕРЕНИЕ V'; break;
    }
    
    dimensionIndicator.innerHTML = `
        <span class="dimension-icon">${'🌀'.repeat(gameState.dimension)}</span>
        <span class="dimension-text">${dimensionText}</span>
    `;
    
    if (gameState.combo >= 10) {
        comboCounter.style.color = '#ffaa00';
        comboCounter.style.textShadow = '0 0 30px #ffaa00';
    } else {
        comboCounter.style.color = '';
        comboCounter.style.textShadow = '';
    }
}

// ==================== СИСТЕМА КОМБО ====================
function addCombo() {
    gameState.combo++;
    
    // Анимация комбо
    comboCounter.classList.add('combo-pulse');
    setTimeout(() => comboCounter.classList.remove('combo-pulse'), 300);
    
    if (gameState.combo > 5 && gameState.combo % 5 === 0) {
        showMessage(`КОМБО x${gameState.combo}!`, 'harmonizer');
    }
    
    clearTimeout(gameState.comboTimeout);
    gameState.comboTimeout = setTimeout(() => {
        gameState.combo = 1;
    }, 2000);
}

// ==================== СИСТЕМА УРОВНЕЙ ====================
function checkLevelUp() {
    if (gameState.score >= gameState.nextLevelScore * gameState.level) {
        gameState.level++;
        gameState.dimension = (gameState.dimension % 5) + 1;
        
        showMessage(`УРОВЕНЬ ${gameState.level}`, 'level-up');
        
        // Эффект взрыва частиц
        for (let i = 0; i < 20; i++) {
            setTimeout(() => {
                if (!gamePaused) spawnParticle(ParticleType.HARMONIZER);
            }, i * 50);
        }
        
        // Создаем красивый взрыв
        for (let i = 0; i < 30; i++) {
            effects.hitEffects.push({
                x: mouseX + random(-200, 200),
                y: mouseY + random(-200, 200),
                color: '#ffaa00',
                value: '✨',
                life: 1,
                angle: random(0, Math.PI * 2),
                speed: random(1, 5)
            });
        }
    }
}

// ==================== СОЗДАНИЕ ЧАСТИЦ ====================
function createParticle(type) {
    const side = Math.floor(random(0, 4));
    let x, y;
    
    if (side === 0) { x = random(0, w); y = -20; }
    else if (side === 1) { x = w + 20; y = random(0, h); }
    else if (side === 2) { x = random(0, w); y = h + 20; }
    else { x = -20; y = random(0, h); }
    
    const angleToCenter = Math.atan2(h/2 - y, w/2 - x);
    const speed = random(0.5, 1.5) * (1 + gameState.level * 0.1);
    
    return {
        x, y,
        vx: Math.cos(angleToCenter + random(-0.5, 0.5)) * speed,
        vy: Math.sin(angleToCenter + random(-0.5, 0.5)) * speed,
        type: type,
        size: random(8, 16),
        trail: [],
        maxTrail: 5,
        pulse: random(0, Math.PI * 2),
        attracted: false
    };
}

// ==================== ГЕНЕРАЦИЯ ЧАСТИЦ ====================
function spawnParticle(forcedType = null) {
    if (gamePaused) return;
    
    let type;
    if (forcedType) {
        type = forcedType;
    } else {
        const rand = Math.random();
        if (rand < 0.6) type = ParticleType.QUANTUM;
        else if (rand < 0.9) type = ParticleType.DISTORTION;
        else type = ParticleType.HARMONIZER;
    }
    
    gameState.particles.push(createParticle(type));
}

// ==================== ОБНОВЛЕНИЕ ЧАСТИЦ ====================
function updateParticles() {
    if (gamePaused) return;
    
    const cursorRadius = 30 + gameState.resonance * 0.4 + gameState.combo;
    const particles = gameState.particles;
    let attracting = false;
    
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        
        // Трейл
        p.trail.push({x: p.x, y: p.y});
        if (p.trail.length > p.maxTrail) p.trail.shift();
        
        // Движение
        if (mouseInside) {
            const dx = p.x - mouseX;
            const dy = p.y - mouseY;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            // Влияние курсора
            if (dist < cursorRadius * 4) {
                const force = (1 - dist / (cursorRadius * 4)) * 0.3;
                
                if (p.type === ParticleType.QUANTUM) {
                    // Притяжение
                    const angle = Math.atan2(mouseY - p.y, mouseX - p.x);
                    p.vx += Math.cos(angle) * force * 1.5;
                    p.vy += Math.sin(angle) * force * 1.5;
                    
                    if (force > 0.1) {
                        attracting = true;
                        p.attracted = true;
                    }
                } else if (p.type === ParticleType.DISTORTION) {
                    // Отталкивание
                    const angle = Math.atan2(p.y - mouseY, p.x - mouseX);
                    p.vx += Math.cos(angle) * force * 2;
                    p.vy += Math.sin(angle) * force * 2;
                } else {
                    // Гармонизаторы
                    const time = Date.now() / 300;
                    const switchAngle = Math.sin(time) * 0.5 + 0.5;
                    const angle = Math.atan2(
                        mouseY - p.y * (1 - switchAngle) + (p.y - mouseY) * switchAngle,
                        mouseX - p.x * (1 - switchAngle) + (p.x - mouseX) * switchAngle
                    );
                    p.vx += Math.cos(angle) * force * 1.2;
                    p.vy += Math.sin(angle) * force * 1.2;
                }
            }
            
            // Коллизия с курсором
            if (dist < cursorRadius) {
                // Применяем эффекты
                gameState.resonance = clamp(gameState.resonance + p.type.resonanceEffect, 0, 100);
                
                const points = p.type.baseScore * gameState.combo * gameState.dimension;
                gameState.score += points;
                
                // Эффект попадания
                cursor.addHitEffect(p.type.color);
                
                // Создаем эффект цифры
                effects.createHitEffect(
                    p.x, p.y, 
                    p.type.color, 
                    p.type === ParticleType.QUANTUM ? `+${points}` :
                    p.type === ParticleType.DISTORTION ? `${points}` : `${points}!`
                );
                
                // Создаем кольцевой эффект
                for (let j = 0; j < 8; j++) {
                    const angle = (j / 8) * Math.PI * 2;
                    effects.effects.push({
                        x: p.x,
                        y: p.y,
                        vx: Math.cos(angle) * 5,
                        vy: Math.sin(angle) * 5,
                        color: p.type.color,
                        size: random(3, 6),
                        life: 1,
                        type: 'spark'
                    });
                }
                
                // Комбо
                if (p.type === ParticleType.QUANTUM) addCombo();
                else if (p.type === ParticleType.DISTORTION) {
                    gameState.combo = 1;
                    clearTimeout(gameState.comboTimeout);
                }
                
                // Сообщение
                showMessage(
                    p.type === ParticleType.QUANTUM ? `+${p.type.baseScore}` :
                    p.type === ParticleType.DISTORTION ? `-15` : `+50 x${gameState.combo}`,
                    p.type.name
                );
                
                // Проверка уровня
                checkLevelUp();
                
                // Удаляем частицу
                particles.splice(i, 1);
                continue;
            }
        }
        
        // Физика
        p.x += p.vx;
        p.y += p.vy;
        
        p.vx *= 0.99;
        p.vy *= 0.99;
        
        // Пульсация
        p.pulse += 0.05;
        
        // Удаление за экраном
        if (p.x < -200 || p.x > w + 200 || p.y < -200 || p.y > h + 200) {
            particles.splice(i, 1);
        }
    }
    
    gameState.attracting = attracting;
}

// ==================== ОТРИСОВКА ====================
function drawBackground() {
    // Градиент
    const gradient = ctx.createRadialGradient(w/2, h/2, 0, w/2, h/2, Math.max(w, h));
    gradient.addColorStop(0, '#1a1f2f');
    gradient.addColorStop(0.5, '#0f1320');
    gradient.addColorStop(1, '#080b12');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    
    // Сетка
    ctx.strokeStyle = `rgba(0, 255, 170, ${0.02 * gameState.dimension + Math.sin(Date.now()/1000)*0.01})`;
    ctx.lineWidth = 1;
    const gridSize = 40 * gameState.dimension;
    
    ctx.beginPath();
    for (let i = 0; i < w; i += gridSize) {
        ctx.moveTo(i, 0);
        ctx.lineTo(i, h);
    }
    for (let i = 0; i < h; i += gridSize) {
        ctx.moveTo(0, i);
        ctx.lineTo(w, i);
    }
    ctx.stroke();
}

function drawParticles() {
    const particles = gameState.particles;
    
    for (const p of particles) {
        // Трейлы
        if (p.trail.length > 1) {
            for (let i = 0; i < p.trail.length - 1; i++) {
                const alpha = (i / p.trail.length) * 0.3;
                ctx.beginPath();
                ctx.moveTo(p.trail[i].x, p.trail[i].y);
                ctx.lineTo(p.trail[i+1].x, p.trail[i+1].y);
                ctx.strokeStyle = p.type.color + Math.floor(alpha * 255).toString(16).padStart(2, '0');
                ctx.lineWidth = p.size * 0.3;
                ctx.shadowColor = p.type.color;
                ctx.shadowBlur = 10;
                ctx.stroke();
            }
        }
        
        // Свечение
        ctx.shadowColor = p.type.color;
        ctx.shadowBlur = 30;
        
        // Градиент
        const gradient = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.size);
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(0.4, p.type.color);
        gradient.addColorStop(1, 'transparent');
        
        const sizeMultiplier = p.attracted ? 1 + Math.sin(Date.now() / 100) * 0.2 : 1;
        
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * sizeMultiplier + Math.sin(p.pulse) * 2, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();
        
        // Ядро
        ctx.shadowBlur = 40;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.3, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        
        p.attracted = false;
    }
    
    ctx.shadowBlur = 0;
}

function drawField() {
    if (!mouseInside) return;
    
    const radius = 30 + gameState.resonance * 0.4 + gameState.combo;
    const pulseIntensity = gameState.attracting ? 1 + Math.sin(Date.now() / 200) * 0.3 : 1;
    
    // Поле влияния
    const gradient = ctx.createRadialGradient(mouseX, mouseY, 0, mouseX, mouseY, radius * 4);
    gradient.addColorStop(0, gameState.combo >= 10 ? `rgba(255,170,0,${0.2 * pulseIntensity})` : 
                          gameState.resonance > 70 ? `rgba(0,255,170,${0.15 * pulseIntensity})` : 
                          `rgba(255,51,102,${0.1 * pulseIntensity})`);
    gradient.addColorStop(1, 'transparent');
    
    ctx.beginPath();
    ctx.arc(mouseX, mouseY, radius * 4, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();
    
    // Линии притяжения
    if (gameState.attracting) {
        effects.createAttractionLines(mouseX, mouseY, gameState.particles, ParticleType);
    }
    
    // Внешний круг
    ctx.beginPath();
    ctx.arc(mouseX, mouseY, radius * 2, 0, Math.PI * 2);
    ctx.strokeStyle = gameState.combo >= 10 ? `rgba(255,170,0,${0.3 * pulseIntensity})` : 
                     `rgba(0,255,170,${0.2 * pulseIntensity})`;
    ctx.setLineDash([5, 15]);
    ctx.lineWidth = 2;
    ctx.shadowColor = gameState.combo >= 10 ? '#ffaa00' : '#00ffaa';
    ctx.shadowBlur = 20;
    ctx.stroke();
    ctx.setLineDash([]);
    
    // Внутренний круг
    ctx.beginPath();
    ctx.arc(mouseX, mouseY, radius * pulseIntensity, 0, Math.PI * 2);
    ctx.strokeStyle = gameState.combo >= 10 ? '#ffaa00' : '#00ffaa';
    ctx.lineWidth = 1;
    ctx.shadowBlur = 30;
    ctx.stroke();
    
    ctx.shadowBlur = 0;
}

// ==================== ГЛАВНЫЙ ЦИКЛ ====================
function gameLoop() {
    if (!gamePaused) {
        // Спавн частиц
        if (gameState.particles.length < 100) {
            for (let i = 0; i < 2; i++) {
                if (Math.random() < 0.1) spawnParticle();
            }
        }
        
        // Обновление
        updateParticles();
        effects.update();
        
        // Отрисовка
        drawBackground();
        drawField();
        drawParticles();
        effects.draw(ctx);
        
        // UI
        updateUI();
    }
    
    // Курсор всегда обновляется
    cursor.update(mouseX, mouseY, gameState.resonance, gameState.combo, gameState.attracting);
    
    requestAnimationFrame(gameLoop);
}

// ==================== ИНИЦИАЛИЗАЦИЯ ====================
for (let i = 0; i < 30; i++) {
    spawnParticle();
}

// Запуск
gameLoop();

// Интервалы
setInterval(() => {
    if (!gamePaused && gameState.particles.length < 120) {
        for (let i = 0; i < 3; i++) {
            spawnParticle();
        }
    }
}, 300);

setInterval(() => {
    if (!gamePaused) {
        gameState.resonance = clamp(gameState.resonance + 0.2, 0, 100);
    }
}, 100);