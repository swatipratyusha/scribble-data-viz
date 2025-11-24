// Network Pulse Visualization - Amber Cubes Edition
const canvas = document.getElementById('networkCanvas');
const ctx = canvas.getContext('2d');

// Color Palette
const COLORS = {
    bg: '#1a1025',           // Dark purple background
    impulseColor: '#7941B0', // Purple/blue for impulse trails
    glowColor: '#BFF800',    // Yellow-green for cube glows
    glass: 'rgba(255, 255, 255, 0.1)',
    glassBorder: 'rgba(191, 248, 0, 0.4)',
    particle: '#BFF800'
};

// Set canvas size
function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
}

resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// Particle class for inside the cubes
class Particle {
    constructor(x, y, bounds) {
        this.x = x + (Math.random() - 0.5) * bounds;
        this.y = y + (Math.random() - 0.5) * bounds;
        this.vx = (Math.random() - 0.5) * 0.2;
        this.vy = (Math.random() - 0.5) * 0.2;
        this.size = Math.random() * 1.5;
        this.alpha = Math.random() * 0.5 + 0.2;
        this.bounds = bounds / 2;
        this.centerX = x;
        this.centerY = y;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;

        // Bounce within bounds
        if (this.x < this.centerX - this.bounds || this.x > this.centerX + this.bounds) this.vx *= -1;
        if (this.y < this.centerY - this.bounds || this.y > this.centerY + this.bounds) this.vy *= -1;

        // Twinkle
        this.alpha += (Math.random() - 0.5) * 0.05;
        this.alpha = Math.max(0.1, Math.min(0.8, this.alpha));
    }

    draw(ctx) {
        ctx.fillStyle = `rgba(255, 193, 7, ${this.alpha})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

// Node class - Two types: Cube (with image) or Point
class Node {
    constructor(data, isCube = false) {
        this.id = data.id;
        this.label = data.label;
        this.x = data.x * canvas.width / window.devicePixelRatio;
        this.y = data.y * canvas.height / window.devicePixelRatio;
        this.isCube = isCube;
        this.intensity = 0;
        this.createdAt = data.createdAt; // Account creation timestamp
        this.visible = false; // Starts invisible, revealed progressively

        // For text formation animation
        this.targetX = this.x;
        this.targetY = this.y;
        this.animationProgress = 0;

        if (this.isCube) {
            this.size = 30; // Cube size
            this.particles = [];
            this.hitCount = 0; // Track impulse hits for DP nodes

            // Initialize internal particles
            for (let i = 0; i < 5; i++) {
                this.particles.push(new Particle(this.x, this.y, this.size));
            }
        } else {
            this.radius = 2.5; // Point size
        }
    }

    update() {
        if (this.isCube) {
            // No decay - intensity persists permanently
            this.particles.forEach(p => p.update());
        }
    }

    draw() {
        // Only draw if visible
        if (!this.visible) return;

        if (this.isCube) {
            this.drawSphere();
        } else {
            this.drawPoint();
        }
    }

    drawSphere() {
        const radius = this.size / 2;

        // Outer yellow-green glow (grows with intensity) - subtle and gentle
        if (this.intensity > 0) {
            const glowRadius = radius + 2 + (this.intensity * 4); // Grows from radius+2 to radius+6
            const outerGlow = ctx.createRadialGradient(this.x, this.y, radius, this.x, this.y, glowRadius);
            outerGlow.addColorStop(0, `rgba(191, 248, 0, ${this.intensity * 0.15})`); // #BFF800 - subtle
            outerGlow.addColorStop(0.5, `rgba(191, 248, 0, ${this.intensity * 0.08})`);
            outerGlow.addColorStop(1, 'rgba(191, 248, 0, 0)');

            ctx.fillStyle = outerGlow;
            ctx.beginPath();
            ctx.arc(this.x, this.y, glowRadius, 0, Math.PI * 2);
            ctx.fill();
        }

        // The "Sphere" Body with glassy effect
        ctx.save();

        // Create circular clipping region
        ctx.beginPath();
        ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
        ctx.clip();

        // Dark glassy background
        ctx.fillStyle = 'rgba(30, 20, 40, 0.6)';
        ctx.fill();

        // Draw user image if loaded (circular crop)
        if (userImage && userImage.complete) {
            ctx.globalAlpha = 0.7;
            ctx.drawImage(userImage, this.x - radius, this.y - radius, radius * 2, radius * 2);
            ctx.globalAlpha = 1.0;
        }

        // Draw floating particles
        this.particles.forEach(p => p.draw(ctx));

        ctx.restore();

        // Glassy sphere gradient overlay (creates depth)
        const sphereGradient = ctx.createRadialGradient(
            this.x - radius * 0.3,
            this.y - radius * 0.3,
            0,
            this.x,
            this.y,
            radius
        );
        sphereGradient.addColorStop(0, 'rgba(255, 255, 255, 0.3)'); // Highlight
        sphereGradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.05)');
        sphereGradient.addColorStop(1, 'rgba(0, 0, 0, 0.2)'); // Shadow edge

        ctx.fillStyle = sphereGradient;
        ctx.beginPath();
        ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
        ctx.fill();

        // Glassy border with yellow-green tint
        ctx.strokeStyle = `rgba(191, 248, 0, ${0.4 + this.intensity * 0.5})`; // #BFF800 borders
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
        ctx.stroke();

        // Bright highlight on top (simulating light reflection)
        const highlightGradient = ctx.createRadialGradient(
            this.x - radius * 0.4,
            this.y - radius * 0.4,
            0,
            this.x - radius * 0.4,
            this.y - radius * 0.4,
            radius * 0.5
        );
        highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.6)');
        highlightGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

        ctx.fillStyle = highlightGradient;
        ctx.beginPath();
        ctx.arc(this.x - radius * 0.4, this.y - radius * 0.4, radius * 0.5, 0, Math.PI * 2);
        ctx.fill();
    }

    drawPoint() {
        // Persistent glow that grows with intensity - yellow-green color
        if (this.intensity > 0) {
            const glowRadius = 15 + this.intensity * 25;
            const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, glowRadius);

            // Bright yellow-green glow (#BFF800)
            const glowAlpha = this.intensity * 0.4;
            gradient.addColorStop(0, `rgba(191, 248, 0, ${glowAlpha})`);
            gradient.addColorStop(0.3, `rgba(191, 248, 0, ${glowAlpha * 0.6})`);
            gradient.addColorStop(0.6, `rgba(191, 248, 0, ${glowAlpha * 0.3})`);
            gradient.addColorStop(1, 'rgba(191, 248, 0, 0)');

            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(this.x, this.y, glowRadius, 0, Math.PI * 2);
            ctx.fill();
        }

        // Node dot - yellow-green color
        const dotBrightness = 0.3 + this.intensity * 0.7;
        ctx.fillStyle = `rgba(191, 248, 0, ${dotBrightness})`; // #BFF800
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();

        // Center dot - brighter yellow-green
        const centerBrightness = 0.5 + this.intensity * 0.5;
        ctx.fillStyle = `rgba(224, 255, 0, ${centerBrightness})`; // Lighter yellow-green
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius * 0.6, 0, Math.PI * 2);
        ctx.fill();
    }

    receiveImpulse() {
        this.intensity = Math.min(this.intensity + 0.4, 1.5);

        // Track hits for DP sphere nodes
        if (this.isCube) {
            this.hitCount++;
            checkAllDPNodesComplete();
        }
    }
}

// Impulse class - Neon Energy
class Impulse {
    constructor(fromNode, toNode, channel) {
        this.from = fromNode;
        this.to = toNode;
        this.channel = channel;
        this.progress = 0;
        this.speed = 0.018 + 0.009; // 1.5x faster than original
        this.active = true;
    }

    update() {
        this.progress += this.speed;

        if (this.progress >= 1) {
            this.to.receiveImpulse();
            this.active = false;
            transactionCount++;
            updateStats();
        }
    }

    draw() {
        const currentPos = getPointOnChannel(this.channel, this.progress);

        // Trail
        const trailLength = 0.1;
        ctx.beginPath();
        for (let i = 0; i <= 10; i++) {
            const t = Math.max(0, this.progress - trailLength * (i / 10));
            const pos = getPointOnChannel(this.channel, t);
            if (i === 0) ctx.moveTo(pos.x, pos.y);
            else ctx.lineTo(pos.x, pos.y);
        }

        ctx.lineCap = 'round';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(121, 65, 176, 0.6)'; // #7941B0 trail
        ctx.stroke();

        // Head Glow
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#BFF800'; // Yellow-green head glow
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(currentPos.x, currentPos.y, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
    }
}

// Load user image
const userImage = new Image();
userImage.src = 'dp.PNG';

// Initialize nodes - use isDPNode flag from data
const nodes = networkData.nodes.map((nodeData) => {
    const isCube = nodeData.isDPNode || false;
    return new Node(nodeData, isCube);
});
const nodeMap = {};
nodes.forEach(node => nodeMap[node.id] = node);

// Get list of cube nodes for targeting
const cubeNodes = nodes.filter(node => node.isCube);

// Create static channels - only to cube nodes
const channels = [];
nodes.forEach(fromNode => {
    cubeNodes.forEach(toNode => {
        if (fromNode.id !== toNode.id) {
            const dx = toNode.x - fromNode.x;
            const dy = toNode.y - fromNode.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            const perpX = -dy / distance;
            const perpY = dx / distance;
            const curveAmount = distance * 0.2;
            const midX = (fromNode.x + toNode.x) / 2;
            const midY = (fromNode.y + toNode.y) / 2;

            const curveDir = Math.random() > 0.5 ? 1 : -1;
            const controlX = midX + perpX * curveAmount * curveDir;
            const controlY = midY + perpY * curveAmount * curveDir;

            channels.push({
                from: fromNode,
                to: toNode,
                weight: Math.max(1, Math.min(10, Math.floor(10 / (distance / 100 + 0.1)))),
                controlX: controlX,
                controlY: controlY,
                brightness: 0.08 // Initial opacity, will increase with usage
            });
        }
    });
});

function getPointOnChannel(channel, t) {
    const x = (1 - t) * (1 - t) * channel.from.x +
        2 * (1 - t) * t * channel.controlX +
        t * t * channel.to.x;
    const y = (1 - t) * (1 - t) * channel.from.y +
        2 * (1 - t) * t * channel.controlY +
        t * t * channel.to.y;
    return { x, y };
}

// Global animation state
let allDPNodesComplete = false;
let isFormingText = false;
let textFormationStartTime = 0;
const TEXT_ANIMATION_DURATION = 730; // 1 second (2x faster)
let dotX = 0;
let dotY = 0;

// Generate positions for "scribble . network" composition
function startTextFormation() {
    isFormingText = true;
    textFormationStartTime = Date.now();

    // 1. Trigger "scribble" text fade-in
    const scribbleText = document.getElementById('scribbleText');
    if (scribbleText) {
        scribbleText.classList.add('visible');
    }

    // Force all nodes to be visible immediately for text formation
    nodes.forEach(node => {
        node.visible = true;
    });

    // Use logical width/height for positioning (accounting for DPI scaling)
    const logicalWidth = canvas.width / window.devicePixelRatio;
    const logicalHeight = canvas.height / window.devicePixelRatio;

    // 2. Animate DP nodes to form the Dot "."
    // Use global dotX and dotY, place exactly in center
    dotX = logicalWidth * 0.5; // 50% of logical width
    dotY = logicalHeight / 2; // vertically centered

    const dpNodes = nodes.filter(n => n.isCube);
    dpNodes.forEach(node => {
        node.targetX = dotX;
        node.targetY = dotY;
        node.originalX = node.x;
        node.originalY = node.y;
        node.animationProgress = 0;
    });

    // 3. Animate regular nodes to form "network"
    const text = "network";
    const fontSize = 100; // Match CSS font size
    const fontSpec = `bold ${fontSize}px 'Orbitron', sans-serif`;

    // Ensure font is loaded before measuring
    document.fonts.load(fontSpec).then(() => {
        // Create temporary canvas to measure text and get pixel positions
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = logicalWidth; // Use logical size for temp canvas
        tempCanvas.height = logicalHeight;
        const tempCtx = tempCanvas.getContext('2d');
        tempCtx.font = fontSpec;
        tempCtx.textAlign = 'center'; // Center aligned for 75% positioning
        tempCtx.textBaseline = 'middle';

        // Position "network" centered at 75% width
        const networkCenterX = logicalWidth * 0.75; // 75% of logical width
        tempCtx.fillStyle = 'white';
        tempCtx.fillText(text, networkCenterX, logicalHeight / 2);

        // Get pixel data
        const imageData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
        const pixels = imageData.data;

        // Collect all white pixels (text positions)
        const textPositions = [];
        // Sample every pixel for maximum definition
        for (let y = 0; y < tempCanvas.height; y += 1) {
            for (let x = 0; x < tempCanvas.width; x += 1) {
                const index = (y * tempCanvas.width + x) * 4;
                if (pixels[index + 3] > 128) {
                    textPositions.push({ x, y });
                }
            }
        }

        if (textPositions.length === 0) {
            console.error("No text pixels found! Font might not have rendered.");
            return;
        }

        // Get regular (non-DP) nodes
        const regularNodes = nodes.filter(n => !n.isCube);

        // Distribute nodes to text positions
        const positionsToUse = textPositions.length > regularNodes.length
            ? sampleArray(textPositions, regularNodes.length)
            : textPositions;

        regularNodes.forEach((node, index) => {
            const targetPos = positionsToUse[index % positionsToUse.length];
            if (targetPos) {
                node.targetX = targetPos.x;
                node.targetY = targetPos.y;
                node.originalX = node.x;
                node.originalY = node.y;
                node.animationProgress = 0;
            }
        });

        console.log(`Composition started: Dot at (${dotX}, ${dotY}), Network text with ${regularNodes.length} nodes`);
    });
}

// Helper function to randomly sample array
function sampleArray(array, count) {
    const shuffled = [...array].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, count);
}

// Check if all DP nodes have received 5 hits
function checkAllDPNodesComplete() {
    if (allDPNodesComplete) return; // Already complete

    const dpNodes = nodes.filter(n => n.isCube);
    const allComplete = dpNodes.every(n => n.hitCount >= 5);

    if (allComplete) {
        allDPNodesComplete = true;
        console.log('All DP nodes complete! Starting text formation...');
        setTimeout(startTextFormation, 1000); // Wait 1 second before starting animation
    }
}

const impulses = [];
let transactionCount = 0;

function generateTransaction() {
    // Stop generating if all DP nodes are complete
    if (allDPNodesComplete) return;

    // Get only channels where both nodes are visible AND destination hasn't reached hit limit
    const visibleChannels = channels.filter(ch => {
        if (!ch.from.visible || !ch.to.visible) return false;

        // If destination is a cube/sphere, check hit limit
        if (ch.to.isCube && ch.to.hitCount >= 5) return false;

        return true;
    });

    if (visibleChannels.length === 0) return; // No visible channels yet

    // Pick a random visible channel
    const channel = visibleChannels[Math.floor(Math.random() * visibleChannels.length)];
    if (channel) {
        // Increase channel brightness when transmitting
        channel.brightness = Math.min(channel.brightness + 0.18, 1.0); // +0.18, capped at 1.0
        impulses.push(new Impulse(channel.from, channel.to, channel));
    }
}

setInterval(() => {
    // Generate transactions at a steady, fast rate
    generateTransaction();
}, 50);

function updateStats() {
    document.getElementById('nodeCount').textContent = nodes.length;
    document.getElementById('txCount').textContent = transactionCount;

    const activeImpulses = impulses.length;
    let activity = 'Low';
    if (activeImpulses > 15) activity = 'High';
    else if (activeImpulses > 8) activity = 'Medium';

    document.getElementById('activity').textContent = activity;
}

function drawChannels() {
    channels.forEach(channel => {
        // Only draw channels where both nodes are visible
        if (!channel.from.visible || !channel.to.visible) return;

        // Use dynamic brightness (no decay - channels accumulate brightness permanently)
        ctx.strokeStyle = `rgba(121, 65, 176, ${channel.brightness})`;
        ctx.lineWidth = 0.3;
        ctx.beginPath();
        ctx.moveTo(channel.from.x, channel.from.y);
        ctx.quadraticCurveTo(
            channel.controlX,
            channel.controlY,
            channel.to.x,
            channel.to.y
        );
        ctx.stroke();
    });
}

// Time tracking for progressive reveal
let startTime = Date.now();
let elapsedTime = 0;

// Dot animation state
let dotState = 'forming'; // 'forming', 'flashing', 'solid'
let flashOpacity = 0;

function animate() {
    // Update elapsed time (in seconds)
    elapsedTime = (Date.now() - startTime) / 1000;

    // Reveal nodes based on elapsed time
    nodes.forEach(node => {
        if (!node.visible && elapsedTime >= node.createdAt) {
            node.visible = true;
        }
    });

    // Clear with deep purple
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Only draw channels between visible nodes
    drawChannels();

    // Update and draw impulses
    for (let i = impulses.length - 1; i >= 0; i--) {
        impulses[i].update();
        impulses[i].draw();
        if (!impulses[i].active) impulses.splice(i, 1);
    }

    // Update node positions for both regular and DP nodes during text formation
    if (isFormingText) {
        const elapsed = Date.now() - textFormationStartTime;
        const progress = Math.min(elapsed / TEXT_ANIMATION_DURATION, 1);

        // Easing function (easeInOutQuad)
        const eased = progress < 0.5
            ? 2 * progress * progress
            : 1 - Math.pow(-2 * progress + 2, 2) / 2;

        nodes.forEach(node => {
            if (node.animationProgress < 1) {
                node.animationProgress = eased;
                if (node.originalX !== undefined && node.originalY !== undefined) {
                    node.x = node.originalX + (node.targetX - node.originalX) * eased;
                    node.y = node.originalY + (node.targetY - node.originalY) * eased;
                }
            }
        });

        // Check if DP nodes have merged (animation complete)
        if (dotState === 'forming' && progress >= 1) {
            dotState = 'flashing';
            flashOpacity = 1.0;
        }
    }

    // Update and draw nodes
    nodes.forEach(node => {
        node.update();
        // Hide DP nodes if we are in solid state
        if (node.isCube && dotState === 'solid') {
            return;
        }
        node.draw();
    });

    // Handle Dot Transition (Flash -> Solid)
    if (dotState === 'flashing') {
        // Draw Solid Dot behind flash
        ctx.beginPath();
        ctx.arc(dotX, dotY, 6, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.glowColor; // #BFF800
        ctx.fill();

        // Draw Flash
        ctx.beginPath();
        ctx.arc(dotX, dotY, 20, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${flashOpacity})`;
        ctx.fill();

        flashOpacity -= 0.05; // Fade out speed
        if (flashOpacity <= 0) {
            dotState = 'solid';
        }
    } else if (dotState === 'solid') {
        // Draw Solid Dot (No Glow)
        ctx.beginPath();
        ctx.arc(dotX, dotY, 6, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.glowColor; // #BFF800
        ctx.fill();
    } else if (isFormingText) {
        // During formation, we might want to draw the target dot faintly or just let nodes converge
        // Current behavior: DP nodes draw themselves.
        // We can add a small glow at the center to guide them if desired, but user wants clean.
    }

    requestAnimationFrame(animate);
} // end of animate function

// Initial calls to start the animation loop
updateStats();
animate();

for (let i = 0; i < 5; i++) {
    setTimeout(generateTransaction, i * 200);
}