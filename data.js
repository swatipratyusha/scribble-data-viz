// Mock dataset for network nodes and transactions
// Generate 261 nodes with random positions and dual-timeline timestamps
const nodeCount = 800;
const nodeDataArray = [];

// We'll assign node types first, then create two separate timelines
// Randomly select 10 indices to be DP sphere nodes
const dpIndices = new Set();
while (dpIndices.size < 10) {
    dpIndices.add(Math.floor(Math.random() * nodeCount));
}

// Create two separate timelines
let dpTime = 0;
let regularTime = 0;

for (let i = 1; i <= nodeCount; i++) {
    const isDPNode = dpIndices.has(i - 1);

    nodeDataArray.push({
        id: `node${i}`,
        label: `Node ${i}`,
        x: Math.random(), // Random x position between 0 and 1
        y: Math.random(), // Random y position between 0 and 1
        createdAt: isDPNode ? dpTime : regularTime, // Use appropriate timeline
        isDPNode: isDPNode // Mark DP nodes for later identification
    });

    // Advance the appropriate timeline
    if (isDPNode) {
        dpTime += 0.5 + Math.random() * 1.5; // 0.5-2 seconds for DP nodes
    } else {
        regularTime += 0.025 + 2 * 0.05; // 2x faster: 0.025-0.075 seconds
    }
}

// Generate transaction patterns between random nodes
// Create connections between nodes that are relatively close to each other
const transactionPatterns = [];
const numPatterns = 200; // Number of transaction patterns

for (let i = 0; i < numPatterns; i++) {
    const fromIndex = Math.floor(Math.random() * nodeCount);
    const toIndex = Math.floor(Math.random() * nodeCount);

    // Avoid self-loops
    if (fromIndex !== toIndex) {
        const fromNode = nodeDataArray[fromIndex];
        const toNode = nodeDataArray[toIndex];

        // Calculate distance to create weighted patterns (closer nodes have higher weight)
        const dx = fromNode.x - toNode.x;
        const dy = fromNode.y - toNode.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        // Weight inversely proportional to distance (closer = higher weight)
        // Scale to 1-10 range
        const weight = Math.max(1, Math.min(10, Math.floor(10 / (distance + 0.1))));

        transactionPatterns.push({
            from: fromNode.id,
            to: toNode.id,
            weight: weight
        });
    }
}

const networkData = {
    nodes: nodeDataArray,
    transactionPatterns: transactionPatterns
};
