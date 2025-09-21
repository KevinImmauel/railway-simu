"use client"
import React, { useState, useEffect, useRef, useCallback } from 'react';

const BLOCK_LENGTH_KM = 2.0; 

/**
 * NEW Helper Function: Gets the unique ID of the specific 1km sub-block a train is currently in,
 * based on its progress along the entire track segment.
 */
const getBlockIdForProgress = (edge, progress) => {
    if (!edge) return null;
    // Calculate how many 1km blocks this edge is divided into
    const totalBlocks = Math.ceil(edge.length / BLOCK_LENGTH_KM);
    // Find which block the train is currently in based on its progress (0.0 to 1.0)
    // We cap it at totalBlocks - 1 to prevent array-out-of-bounds errors at progress 1.0
    const currentBlockIndex = Math.min(Math.floor(progress * totalBlocks), totalBlocks - 1);
    
    // Return the unique block ID, e.g., "A-B_b0", "A-B_b1", etc.
    return `${edge.from}-${edge.to}_b${currentBlockIndex}`;
}

// --- DATA & CONFIGURATION ---
const networkLayout = {
  // NODES (Unchanged)
  nodes: {
    'J': { x: 120, y: 80 }, 'K': { x: 250, y: 130 }, 'O': { x: 150, y: 250 },
    'P': { x: 80, y: 450 }, 'A': { x: 280, y: 220 }, 'B': { x: 380, y: 300 },
    'E': { x: 420, y: 420 }, 'Q': { x: 350, y: 530 }, 'C': { x: 550, y: 250 },
    'L': { x: 480, y: 90 }, 'F': { x: 600, y: 380 }, 'R': { x: 580, y: 540 },
    'M': { x: 720, y: 140 }, 'D': { x: 750, y: 280 }, 'G': { x: 800, y: 450 },
    'S': { x: 770, y: 580 }, 'N': { x: 920, y: 110 }, 'H': { x: 900, y: 320 },
    'I': { x: 940, y: 480 }, 'T': { x: 910, y: 600 },
  },
  // EDGES (Unchanged)
  edges: [
    { from:'A', to:'B', length: 5.0, capacity: 2, maxSpeed: 2.2 }, { from:'B', to:'A', length: 5.0, capacity: 2, maxSpeed: 2.2 },
    { from:'B', to:'C', length: 4.0, capacity: 2, maxSpeed: 2.4 }, { from:'C', to:'B', length: 4.0, capacity: 2, maxSpeed: 2.4 },
    { from:'C', to:'D', length: 6.0, capacity: 2, maxSpeed: 1.8 }, { from:'D', to:'C', length: 6.0, capacity: 2, maxSpeed: 1.8 },
    { from:'D', to:'H', length: 8.0, capacity: 1, maxSpeed: 2.5 }, { from:'H', to:'D', length: 8.0, capacity: 1, maxSpeed: 2.5 },
    { from:'O', to:'E', length: 5.0, capacity: 1, maxSpeed: 1.9 }, { from:'E', to:'O', length: 5.0, capacity: 1, maxSpeed: 1.9 },
    { from:'E', to:'F', length: 4.0, capacity: 1, maxSpeed: 2.1 }, { from:'F', to:'E', length: 4.0, capacity: 1, maxSpeed: 2.1 },
    { from:'F', to:'G', length: 6.0, capacity: 1, maxSpeed: 1.8 }, { from:'G', to:'F', length: 6.0, capacity: 1, maxSpeed: 1.8 },
    { from:'J', to:'K', length: 5.0, capacity: 1, maxSpeed: 2.0 }, { from:'K', to:'J', length: 5.0, capacity: 1, maxSpeed: 2.0 },
    { from:'K', to:'L', length: 4.0, capacity: 1, maxSpeed: 2.2 }, { from:'L', to:'K', length: 4.0, capacity: 1, maxSpeed: 2.2 },
    { from:'L', to:'M', length: 6.0, capacity: 1, maxSpeed: 1.9 }, { from:'M', to:'L', length: 6.0, capacity: 1, maxSpeed: 1.9 },
    { from:'M', to:'N', length: 8.0, capacity: 1, maxSpeed: 2.3 }, { from:'N', to:'M', length: 8.0, capacity: 1, maxSpeed: 2.3 },
    { from:'P', to:'Q', length: 5.0, capacity: 1, maxSpeed: 1.8 }, { from:'Q', to:'P', length: 5.0, capacity: 1, maxSpeed: 1.8 },
    { from:'Q', to:'R', length: 4.0, capacity: 1, maxSpeed: 2.0 }, { from:'R', to:'Q', length: 4.0, capacity: 1, maxSpeed: 2.0 },
    { from:'R', to:'S', length: 6.0, capacity: 1, maxSpeed: 1.7 }, { from:'S', to:'R', length: 6.0, capacity: 1, maxSpeed: 1.7 },
    { from:'S', to:'T', length: 8.0, capacity: 1, maxSpeed: 2.1 }, { from:'T', to:'S', length: 8.0, capacity: 1, maxSpeed: 2.1 },
    { from:'J', to:'A', length: 3.0, capacity: 1, maxSpeed: 1.6 }, { from:'A', to:'J', length: 3.0, capacity: 1, maxSpeed: 1.6 },
    { from:'K', to:'A', length: 3.0, capacity: 1, maxSpeed: 1.6 }, { from:'A', to:'K', length: 3.0, capacity: 1, maxSpeed: 1.6 },
    { from:'K', to:'C', length: 3.0, capacity: 1, maxSpeed: 1.6 }, { from:'C', to:'K', length: 3.0, capacity: 1, maxSpeed: 1.6 },
    { from:'L', to:'C', length: 3.0, capacity: 1, maxSpeed: 1.6 }, { from:'C', to:'L', length: 3.0, capacity: 1, maxSpeed: 1.6 },
    { from:'M', to:'D', length: 3.0, capacity: 1, maxSpeed: 1.6 }, { from:'D', to:'M', length: 3.0, capacity: 1, maxSpeed: 1.6 },
    { from:'N', to:'H', length: 4.0, capacity: 1, maxSpeed: 1.5 }, { from:'H', to:'N', length: 4.0, capacity: 1, maxSpeed: 1.5 },
    { from:'B', to:'E', length: 3.0, capacity: 1, maxSpeed: 2.0 }, { from:'E', to:'B', length: 3.0, capacity: 1, maxSpeed: 2.0 },
    { from:'C', to:'F', length: 3.5, capacity: 1, maxSpeed: 1.8 }, { from:'F', to:'C', length: 3.5, capacity: 1, maxSpeed: 1.8 },
    { from:'D', to:'G', length: 3.5, capacity: 1, maxSpeed: 1.8 }, { from:'G', to:'D', length: 3.5, capacity: 1, maxSpeed: 1.8 },
    { from:'A', to:'O', length: 3.0, capacity: 1, maxSpeed: 1.7 }, { from:'O', to:'A', length: 3.0, capacity: 1, maxSpeed: 1.7 },
    { from:'H', to:'I', length: 3.0, capacity: 1, maxSpeed: 1.7 }, { from:'I', to:'H', length: 3.0, capacity: 1, maxSpeed: 1.7 },
    { from:'O', to:'P', length: 4.0, capacity: 1, maxSpeed: 1.4 }, { from:'P', to:'O', length: 4.0, capacity: 1, maxSpeed: 1.4 },
    { from:'E', to:'Q', length: 3.5, capacity: 1, maxSpeed: 1.5 }, { from:'Q', to:'E', length: 3.5, capacity: 1, maxSpeed: 1.5 },
    { from:'F', to:'R', length: 3.5, capacity: 1, maxSpeed: 1.5 }, { from:'R', to:'F', length: 3.5, capacity: 1, maxSpeed: 1.5 },
    { from:'G', to:'S', length: 3.5, capacity: 1, maxSpeed: 1.5 }, { from:'S', to:'G', length: 3.5, capacity: 1, maxSpeed: 1.5 },
    { from:'I', to:'T', length: 4.0, capacity: 1, maxSpeed: 1.4 }, { from:'T', to:'I', length: 4.0, capacity: 1, maxSpeed: 1.4 },
    { from:'A', to:'C', length: 5.0, capacity: 1, maxSpeed: 2.5 }, { from:'C', to:'A', length: 5.0, capacity: 1, maxSpeed: 2.5 },
    { from:'C', to:'E', length: 4.0, capacity: 1, maxSpeed: 1.9 }, { from:'E', to:'C', length: 4.0, capacity: 1, maxSpeed: 1.9 },
    { from:'G', to:'I', length: 2.5, capacity: 1, maxSpeed: 2.0 }, { from:'I', to:'G', length: 2.5, capacity: 1, maxSpeed: 2.0 }
  ]
};

const trainTypes = {
    GHOST:     { color: '#9f7aea', priority: 0, speed: 3.5, name: 'Ghost' },
    EXPRESS:   { color: '#e53e3e', priority: 1, speed: 2.0, name: 'Express' },
    REGIONAL:  { color: '#dd6b20', priority: 2, speed: 1.8, name: 'Regional' },
    LOCAL:     { color: '#3182ce', priority: 2, speed: 1.5, name: 'Local' },
    FREIGHT:   { color: '#38a169', priority: 3, speed: 1.0, name: 'Freight' },
    MAINTENANCE: { color: '#718096', priority: 4, speed: 0.8, name: 'Maintenance' }
};

// --- OPTIMIZATION: PRE-COMPUTED GRAPH DATA ---
// Create these maps ONCE at startup, outside any component or loop.

// 1. Adjacency List for fast O(1) neighbor lookups in Dijkstra pathfinding
const adjacencyList = new Map();
networkLayout.edges.forEach(edge => {
    if (!adjacencyList.has(edge.from)) {
        adjacencyList.set(edge.from, []);
    }
    adjacencyList.get(edge.from).push(edge);
});

// 2. Edge Data Map for fast O(1) edge lookups during simulation ticks
const edgeDataMap = new Map(networkLayout.edges.map(edge => {
    return [`${edge.from}-${edge.to}`, edge];
}));

// --- REFACTORED PATHFINDER ---
// This Dijkstra implementation is much more efficient.
// It uses a simple Set and finds the min-distance node, which is perfectly fast for 20 nodes.
// It also reads from the pre-computed adjacencyList for O(1) neighbor lookups.
const findFastestPath = (startNode, endNode, trainTypeName) => {
  const distances = new Map();
  const previousNodes = new Map();
  const unvisited = new Set(Object.keys(networkLayout.nodes));

  const trainTypeData = trainTypes[trainTypeName];
  if (!trainTypeData) {
    console.error(`Unknown train type: ${trainTypeName}`);
    return [];
  }

  // 1. Initialize all distances
  unvisited.forEach(node => {
    distances.set(node, Infinity);
    previousNodes.set(node, null);
  });
  distances.set(startNode, 0);

  while (unvisited.size > 0) {
    // 2. Find the unvisited node with the smallest distance
    let currentNode = null;
    let minDistance = Infinity;
    
    for (const node of unvisited) {
      const dist = distances.get(node);
      if (dist < minDistance) {
        minDistance = dist;
        currentNode = node;
      }
    }

    // If no reachable node is found, or we found the end, break
    if (currentNode === null || minDistance === Infinity) {
      break;
    }
    if (currentNode === endNode) {
      break;
    }

    unvisited.delete(currentNode); // Mark as visited

    // 3. Check all neighbors using the pre-computed adjacency list (FAST)
    const neighbors = adjacencyList.get(currentNode) || [];
    for (const edge of neighbors) {
      const neighbor = edge.to;
      if (!unvisited.has(neighbor)) continue; // Skip already-visited nodes

      // Calculate the dynamic time-cost
      const actualSpeed = Math.min(trainTypeData.speed, edge.maxSpeed);
      const timeCost = edge.length / actualSpeed;
      const newDist = minDistance + timeCost;

      if (newDist < distances.get(neighbor)) {
        distances.set(neighbor, newDist);
        previousNodes.set(neighbor, currentNode);
      }
    }
  }

  // 4. Reconstruct path
  const path = [];
  let current = endNode;
  while (current) {
    path.unshift(current);
    current = previousNodes.get(current);
  }

  if (path[0] === startNode) {
    return path; // Path found
  } else {
    return []; // No path found
  }
};

// --- GET INITIAL TRAINS (Unchanged) ---
// This function is already well-designed. It's just a data manifest
// that calls the (now much faster) pathfinder.
const getInitialTrains = () => {
  const trainManifest = [
    { id: 'GHOST_1', type: 'GHOST', start: 'P', end: 'N' },
    { id: 'EXPRESS_1', type: 'EXPRESS', start: 'A', end: 'H' },
    { id: 'EXPRESS_2', type: 'EXPRESS', start: 'N', end: 'J' },
    { id: 'LOCAL_1', type: 'LOCAL', start: 'T', end: 'J' },
    { id: 'LOCAL_2', type: 'LOCAL', start: 'P', end: 'F' },
    { id: 'LOCAL_3', type: 'LOCAL', start: 'J', end: 'G' },
    { id: 'REGIONAL_1', type: 'REGIONAL', start: 'L', end: 'R' },
    { id: 'REGIONAL_2', type: 'REGIONAL', start: 'T', end: 'K' },
    { id: 'FREIGHT_1', type: 'FREIGHT', start: 'O', end: 'S' },
    { id: 'FREIGHT_2', type: 'FREIGHT', start: 'N', end: 'T' },
    { id: 'MAINTENANCE_1', type: 'MAINTENANCE', start: 'Q', end: 'M' },
  ];

  const initialTrains = trainManifest.map(order => {
    const calculatedPath = findFastestPath(order.start, order.end, order.type);
    if (calculatedPath.length <= 1) {
        console.warn(`No valid path found for train ${order.id} from ${order.start} to ${order.end}. Skipping train.`);
        return null;
    }
    return {
      id: order.id,
      type: order.type,
      currentNode: order.start,
      destination: order.end,
      path: calculatedPath,
      pathIndex: 0,
      status: 'STOPPED_AT_STATION',
      progress: 0,
      waitUntil: 0,
      totalDelay: 0,
    };
  }).filter(train => train !== null);

  return initialTrains;
};

// --- 🧠 CORE LOGIC HOOK (REFACTORED) ---
const useSimulationEngine = () => {
    const [trains, setTrains] = useState([]);
    const [logs, setLogs] = useState([]);
    const [currentTime, setCurrentTime] = useState(0);
    const [isRunning, setIsRunning] = useState(false);

    const animationFrameId = useRef(null);
    const lastUpdateTime = useRef(performance.now());
    
    const trainsRef = useRef(trains);
    const currentTimeRef = useRef(currentTime);
    const logsRef = useRef(logs);
    
    useEffect(() => {
        trainsRef.current = trains;
        currentTimeRef.current = currentTime;
        logsRef.current = logs;
    }, [trains, currentTime, logs]);

    const addLog = useCallback((message, isUrgent = false) => {
        const newLog = `[${currentTimeRef.current.toFixed(1)}s] ${message}`;
        if (isUrgent) {
           setLogs(prev => [...prev.slice(-9), newLog]);
        } else {
           setLogs(prev => [newLog, ...prev.slice(-9, -1)]);
        }
    }, []);
    
    const initializeSimulation = useCallback(() => {
        setIsRunning(false);
        if (animationFrameId.current) {
            cancelAnimationFrame(animationFrameId.current);
        }
        
        // --- NEW: Add a following train to demonstrate ABS ---
        // Get the standard list of trains
        const baseTrains = getInitialTrains();
        // Add a second "Local" train (LOCAL_4) that follows the exact same path as LOCAL_3
        // It will be held at Station J until LOCAL_3 clears the first 1km block.
        const followerTrainPath = findFastestPath('J', 'G', 'LOCAL');
        if (followerTrainPath.length > 1) {
            baseTrains.push({
              id: 'LOCAL_4_FOLLOWER',
              type: 'LOCAL',
              currentNode: 'J',
              destination: 'G',
              path: followerTrainPath,
              pathIndex: 0,
              status: 'STOPPED_AT_STATION',
              progress: 0,
              waitUntil: 0,
              totalDelay: 0,
            });
        }
        
        setTrains(baseTrains);
        setCurrentTime(0);
        setLogs([
            'Simulation Initialized: Automatic Block Signaling (ABS) ACTIVE.',
            'Tracks are now divided into 1.0km signal blocks.',
            'Follower train LOCAL_4 added to shadow LOCAL_3.',
            'Press Start to begin dispatch.'
        ]);
        lastUpdateTime.current = performance.now();
    }, [addLog]);

    useEffect(() => {
        initializeSimulation();
    }, [initializeSimulation]);
    
    // --- SIMULATION STEP (UPGRADED WITH ABS LOGIC) ---
    const simulationStep = useCallback(() => {
        const now = performance.now();
        const deltaTime = (now - lastUpdateTime.current) / 1000;
        lastUpdateTime.current = now;
        
        let currentTrains = [...trainsRef.current];
        const time = currentTimeRef.current + deltaTime;
        
        // This set now stores the IDs of occupied *sub-blocks* (e.g., "A-B_b0", "A-B_b1")
        const occupiedBlocks = new Set();
        
        // --- PHASE 1: MOVEMENT (Physics Phase) ---
        currentTrains = currentTrains.map(train => {
            if (train.status === 'COMPLETED') return train;

            if (train.status === 'WAITING' && time >= train.waitUntil) {
                 train.status = 'STOPPED_AT_STATION';
            }

            if (train.status === 'IN_TRANSIT') {
                const edgeKey = `${train.currentNode}-${train.path[train.pathIndex + 1]}`;
                const edge = edgeDataMap.get(edgeKey);
                
                const actualSpeed = Math.min(trainTypes[train.type].speed, edge.maxSpeed);
                const travelTime = edge.length / actualSpeed; // Total time for the whole segment
                const progressIncrement = deltaTime / travelTime;
                
                train.progress += progressIncrement;
                
                if (train.progress >= 1.0) {
                    const newPathIndex = train.pathIndex + 1;
                    const arrivedAtNode = train.path[newPathIndex];

                    if (newPathIndex >= train.path.length) {
                        addLog(`✅ ${train.id} reached final destination ${arrivedAtNode}`);
                        return { ...train, status: 'COMPLETED', progress: 1.0, currentNode: arrivedAtNode };
                    } else {
                        addLog(`➡️ ${train.id} arrived at ${arrivedAtNode}, waiting for next signal.`);
                        return { 
                            ...train, 
                            pathIndex: newPathIndex, 
                            currentNode: arrivedAtNode, 
                            progress: 0,
                            status: 'STOPPED_AT_STATION'
                        };
                    }
                } else {
                    // --- ABS LOGIC ---
                    // The train is in transit. Find which 1km block it's in and occupy it.
                    const occupiedBlockId = getBlockIdForProgress(edge, train.progress);
                    occupiedBlocks.add(occupiedBlockId);
                    // --- END ABS LOGIC ---
                }
            }
            return train;
        });

        // --- PHASE 2: SIGNALING (Clearance & Dispatch Phase) ---
        const trainsWaitingForClearance = currentTrains
            .filter(t => t.status === 'STOPPED_AT_STATION')
            .sort((a, b) => trainTypes[a.type].priority - trainTypes[b.type].priority);

        trainsWaitingForClearance.forEach(train => {
            if (train.status !== 'STOPPED_AT_STATION') return; 

            const nextSegmentStart = train.currentNode;
            const nextSegmentEnd = train.path[train.pathIndex + 1];
            if (!nextSegmentEnd) return; // Train is at the end of its path
            
            const edgeData = edgeDataMap.get(`${nextSegmentStart}-${nextSegmentEnd}`);
            if (!edgeData) return; 

            // --- ABS SIGNALING LOGIC ---
            // A train at a station (progress: 0.0) only needs the *first sub-block* to be clear.
            const firstBlockId = getBlockIdForProgress(edgeData, 0.0); // Gets "A-B_b0"
            
            let isBlockOccupied = occupiedBlocks.has(firstBlockId);
            // --- END ABS SIGNALING LOGIC ---

            // --- SINGLE TRACK SAFETY (Must check the WHOLE reverse line) ---
            if (!isBlockOccupied && edgeData.capacity === 1) {
                 const reverseEdgeKey = `${nextSegmentEnd}-${nextSegmentStart}`;
                 const reverseEdge = edgeDataMap.get(reverseEdgeKey);
                 if (reverseEdge) {
                    const totalBlocks = Math.ceil(reverseEdge.length / BLOCK_LENGTH_KM);
                    // Check every single sub-block on the reverse path for any oncoming train
                    for (let i = 0; i < totalBlocks; i++) {
                        const reverseProgress = (i + 0.5) / totalBlocks; // Check middle of each sub-block
                        const reverseBlockId = getBlockIdForProgress(reverseEdge, reverseProgress);
                        if (occupiedBlocks.has(reverseBlockId)) {
                            isBlockOccupied = true;
                            addLog(`🚦 ${train.id} HELD at ${nextSegmentStart}, waiting for opposing train to clear single track.`, true);
                            break;
                        }
                    }
                 }
            }

            if (!isBlockOccupied) {
                // GREEN SIGNAL! (Only the first block is clear, but that's all we need)
                train.status = 'IN_TRANSIT';
                const occupiedBlockId = getBlockIdForProgress(edgeData, 0.0); // Occupy the first block
                occupiedBlocks.add(occupiedBlockId); 
                addLog(`🟢 ${train.id} (P${train.priority}) dispatched from ${nextSegmentStart}. Block ${firstBlockId} clear.`, true);
                train.isLoggingWait = false;
            } else {
                // RED SIGNAL. (The first 1km block is still busy)
                if (!train.isLoggingWait) {
                    addLog(`🔴 ${train.id} (P${train.priority}) HELD at ${nextSegmentStart}. Waiting for block ${firstBlockId} to clear.`, true);
                    train.isLoggingWait = true;
                    train.waitUntil = time + 3.0; // Prevent log spam
                }
                if (time > train.waitUntil) {
                   train.isLoggingWait = false;
                }
                train.totalDelay += deltaTime;
            }
        });
        
        setTrains(currentTrains);
        setCurrentTime(time);
        
        animationFrameId.current = requestAnimationFrame(simulationStep);
    }, [addLog]); // Make sure addLog is in the dependency array

    useEffect(() => {
        if (isRunning) {
            lastUpdateTime.current = performance.now();
            animationFrameId.current = requestAnimationFrame(simulationStep);
        } else {
            if (animationFrameId.current) {
                cancelAnimationFrame(animationFrameId.current);
            }
        }
        return () => {
            if (animationFrameId.current) {
                cancelAnimationFrame(animationFrameId.current);
            }
        };
    }, [isRunning, simulationStep]);
    
    return { trains, logs, currentTime, isRunning, setIsRunning, initializeSimulation };
};

// --- 🎨 DRAWING & VISUALIZATION (REFACTORED) ---
// Parameter 'conflicts' removed as it's no longer needed
// --- 🎨 DRAWING & VISUALIZATION (UPGRADED with 1km Block Markers) ---
const drawVisualization = (ctx, trains, currentTime) => {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    const { nodes, edges } = networkLayout;
    const BLOCK_LENGTH_KM = 1.0; // Ensure this is accessible or defined
    
    // --- 1. Draw Base Network (NOW WITH 1KM BLOCK MARKERS) ---
    const drawnEdges = new Set();
    edges.forEach(edge => {
        const edgeId = [edge.from, edge.to].sort().join('-');
        if (drawnEdges.has(edgeId)) return;

        const fromNode = nodes[edge.from];
        const toNode = nodes[edge.to];
        const isDoubleTrack = edges.some(e => e.from === edge.to && e.to === edge.from && e.capacity > 1);
        
        const segmentLength = edge.length;
        const numBlocks = Math.ceil(segmentLength / BLOCK_LENGTH_KM);
        
        // Get unit vector for the edge direction
        const dx = toNode.x - fromNode.x;
        const dy = toNode.y - fromNode.y;
        
        ctx.beginPath();
        if (isDoubleTrack) {
            // --- Draw Double Track ---
            const angle = Math.atan2(dy, dx);
            const offset = 3;
            // Perpendicular vector components
            const perpX = -Math.sin(angle) * offset;
            const perpY = Math.cos(angle) * offset;

            // Draw two parallel lines
            ctx.moveTo(fromNode.x + perpX, fromNode.y + perpY);
            ctx.lineTo(toNode.x + perpX, toNode.y + perpY);
            ctx.moveTo(fromNode.x - perpX, fromNode.y - perpY);
            ctx.lineTo(toNode.x - perpX, toNode.y - perpY);
            ctx.strokeStyle = '#718096';
            ctx.lineWidth = 2;
            ctx.stroke();

        } else {
            // --- Draw Single Track ---
            ctx.moveTo(fromNode.x, fromNode.y);
            ctx.lineTo(toNode.x, toNode.y);
            ctx.strokeStyle = '#a0aec0';
            ctx.lineWidth = 3;
            ctx.stroke();
        }

        // --- NEW: Draw Block Tick Markers ---
        // Now, draw the 1km tick marks on top of these lines
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)'; // Faint white tick
        for (let i = 1; i < numBlocks; i++) {
            const progress = i / numBlocks;
            const blockX = fromNode.x + (dx * progress);
            const blockY = fromNode.y + (dy * progress);
            
            // Draw a small circle as the block signal marker
            ctx.beginPath();
            ctx.arc(blockX, blockY, 3, 0, 2 * Math.PI);
            ctx.fill();
        }
    });

    // --- 2. Draw Active/Held Track Segments (Colors) ---
    // (This logic remains the same - it highlights the *entire station-to-station line*)
    const inTransitTrains = trains.filter(t => t.status === 'IN_TRANSIT');
    const stoppedTrains = trains.filter(t => t.status === 'STOPPED_AT_STATION');
    const greenBlockIds = new Set();
    
    inTransitTrains.forEach(train => {
        if (!train.path[train.pathIndex + 1]) return;
        const fromNode = nodes[train.currentNode];
        const toNode = nodes[train.path[train.pathIndex + 1]];
        if (!fromNode || !toNode) return;
        const blockId = [train.currentNode, train.path[train.pathIndex + 1]].sort().join('-');
        greenBlockIds.add(blockId);
        ctx.beginPath();
        ctx.moveTo(fromNode.x, fromNode.y);
        ctx.lineTo(toNode.x, toNode.y);
        ctx.strokeStyle = '#2ecc71';
        ctx.lineWidth = 5;
        ctx.stroke();
    });

    stoppedTrains.forEach(train => {
        const nextNodeName = train.path[train.pathIndex + 1];
        if (!nextNodeName) return; 
        const fromNode = nodes[train.currentNode];
        const toNode = nodes[nextNodeName];
        if (!fromNode || !toNode) return;
        const blockId = [train.currentNode, nextNodeName].sort().join('-');
        
        if (!greenBlockIds.has(blockId)) {
            ctx.beginPath();
            ctx.moveTo(fromNode.x, fromNode.y);
            ctx.lineTo(toNode.x, toNode.y);
            ctx.strokeStyle = '#e74c3c';
            ctx.lineWidth = 5;
            ctx.stroke();
        }
    });

    // --- 3. Draw Signals (Pulsing Red Halos for Stopped Trains) ---
    // (This logic remains the same)
    const stoppedNodeNames = new Set(stoppedTrains.map(t => t.currentNode));
    stoppedNodeNames.forEach(nodeName => {
        const pos = nodes[nodeName];
        const pulseRadius = 12 + Math.abs(Math.sin(currentTime * 3)) * 4;
        ctx.fillStyle = 'rgba(231, 76, 60, 0.25)';
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, pulseRadius, 0, 2 * Math.PI);
        ctx.fill();
        ctx.strokeStyle = 'rgba(231, 76, 60, 0.7)';
        ctx.lineWidth = 2;
        ctx.stroke();
    });

    // --- 4. Draw Station Nodes (on top of halos/tracks) ---
    // (This logic remains the same)
    Object.entries(nodes).forEach(([name, pos]) => {
        ctx.fillStyle = '#4a5568';
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 8, 0, 2 * Math.PI);
        ctx.fill();
        ctx.fillStyle = '#2d3748';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(name, pos.x, pos.y - 14);
    });

    // --- 5. Draw Trains (on top of colored tracks) ---
    // (This logic remains the same)
    trains.forEach(train => {
        if (train.status === 'COMPLETED') return;
        const startPos = nodes[train.currentNode];
        let trainPos = { x: startPos.x, y: startPos.y };
        let angle = 0;
        if (train.pathIndex + 1 < train.path.length && train.progress > 0) {
            const endPos = nodes[train.path[train.pathIndex + 1]];
            trainPos.x = startPos.x + (endPos.x - startPos.x) * train.progress;
            trainPos.y = startPos.y + (endPos.y - startPos.y) * train.progress;
            angle = Math.atan2(endPos.y - startPos.y, endPos.x - startPos.x);
        }
        ctx.save();
        ctx.translate(trainPos.x, trainPos.y);
        ctx.rotate(angle);
        const trainType = trainTypes[train.type];
        ctx.fillStyle = trainType.color;
        const trainWidth = 22;
        const trainHeight = 12;
        ctx.fillRect(-trainWidth / 2, -trainHeight / 2, trainWidth, trainHeight);
        ctx.strokeStyle = '#2d3748';
        ctx.lineWidth = 1;
        ctx.strokeRect(-trainWidth / 2, -trainHeight / 2, trainWidth, trainHeight);
        ctx.beginPath();
        ctx.moveTo(trainWidth / 2, -trainHeight / 2);
        ctx.lineTo(trainWidth / 2 + 8, 0);
        ctx.lineTo(trainWidth / 2, trainHeight / 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        if (train.status === 'STOPPED_AT_STATION') {
            ctx.fillStyle = 'rgba(231, 76, 60, 0.9)';
            ctx.font = 'bold 12px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('HELD', trainPos.x, trainPos.y + 20);
        }
    });
};

// --- ⚛️ UI COMPONENTS (All Unchanged) ---

const SimulationControls = ({ isRunning, onToggle, onReset, currentTime }) => (
    <div className="bg-white p-4 rounded-lg shadow-md mb-6 flex items-center justify-center gap-4 sticky top-4 z-10">
        <button
            onClick={onToggle}
            className={`px-6 py-2 rounded-md font-semibold text-white transition-transform transform hover:scale-105 ${
                isRunning ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'
            }`}
        >
            {isRunning ? 'Pause' : 'Start'}
        </button>
        <button
            onClick={onReset}
            className="px-6 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-md font-semibold transition-transform transform hover:scale-105"
        >
            Reset
        </button>
        <div className="text-xl font-mono bg-gray-800 text-white px-4 py-2 rounded-md">
            Time: {currentTime.toFixed(1)}s
        </div>
    </div>
);

const Legend = () => (
    <div className="bg-white p-4 rounded-lg shadow-md">
        <h3 className="text-xl font-semibold mb-3 text-gray-700">Legend</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-y-2 gap-x-4">
            {Object.values(trainTypes).map(type => (
                <div key={type.name} className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-sm" style={{ backgroundColor: type.color }}></div>
                    <span className="text-sm font-medium text-gray-600">{type.name} (P{type.priority})</span>
                </div>
            ))}
            <div className="flex items-center gap-2">
                <div className="w-4 h-2 bg-[#a0aec0]" style={{borderTop: '2px solid #a0aec0', borderBottom: '2px solid #a0aec0', height: '1rem'}}></div>
                <span className="text-sm font-medium text-gray-600">Double Track</span>
            </div>
            <div className="flex items-center gap-2">
                <div className="w-4 h-1 bg-[#cbd5e0]" style={{height: '1rem'}}></div>
                <span className="text-sm font-medium text-gray-600">Single Track</span>
            </div>
             <div className="flex items-center gap-2">
                <div className="w-4 h-1.5" style={{backgroundColor: '#2ecc71'}}></div>
                <span className="text-sm font-medium text-gray-600">Cleared Route</span>
            </div>
             <div className="flex items-center gap-2">
                <div className="w-4 h-1.5" style={{backgroundColor: '#e74c3c'}}></div>
                <span className="text-sm font-medium text-gray-600">Held (Red Signal)</span>
            </div>
        </div>
    </div>
);

const SimulationStats = ({ trains }) => {
    const completed = trains.filter(t => t.status === 'COMPLETED').length;
    const active = trains.filter(t => t.status !== 'COMPLETED').length;
    const totalDelay = trains.reduce((acc, t) => acc + t.totalDelay, 0);

    return (
        <div className="bg-white p-4 rounded-lg shadow-md">
            <h3 className="text-xl font-semibold mb-3 text-gray-700">Simulation Stats</h3>
            <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                    <div className="text-2xl font-bold text-blue-600">{active}</div>
                    <div className="text-sm text-gray-500">Active Trains</div>
                </div>
                <div>
                    <div className="text-2xl font-bold text-green-600">{completed}</div>
                    <div className="text-sm text-gray-500">Completed</div>
                </div>
                <div>
                    <div className="text-2xl font-bold text-orange-600">{totalDelay.toFixed(1)}s</div>
                    <div className="text-sm text-gray-500">Total Delay</div>
                </div>
            </div>
        </div>
    );
};

const TrainStatusPanel = ({ trains }) => (
    <div className="bg-white p-4 rounded-lg shadow-md">
        <h3 className="text-xl font-semibold mb-3 text-gray-700">Train Status</h3>
        <div className="space-y-2 max-h-96 overflow-y-auto pr-2">
            {[...trains]
                .filter(t => t.status !== 'COMPLETED') // Hide completed trains from main list
                .sort((a,b) => trainTypes[a.type].priority - trainTypes[b.type].priority)
                .map(train => (
                <div key={train.id} className="flex justify-between items-center p-2 bg-gray-50 rounded-md">
                    <div className="flex items-center gap-3">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: trainTypes[train.type].color }}></div>
                        <span className="font-bold text-gray-800 text-sm">{train.id}</span>
                        <span className="text-xs text-gray-500 hidden md:inline">
                           {train.path[train.pathIndex]} → {train.path[train.pathIndex + 1] || train.destination}
                        </span>
                    </div>
                    <div className="text-right flex items-center gap-3">
                        {train.totalDelay > 0 && (
                            <div className="text-xs text-orange-600 font-semibold">
                                +{train.totalDelay.toFixed(1)}s
                            </div>
                        )}
                        <div className={`text-xs font-bold px-2 py-1 rounded-full ${
                          train.status === 'IN_TRANSIT' ? 'bg-green-100 text-green-800' :
                          train.status === 'STOPPED_AT_STATION' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-gray-200 text-gray-800'
                        }`}>
                            {train.status === 'IN_TRANSIT' ? 'IN TRANSIT' : 'HELD AT STATION'}
                        </div>
                    </div>
                </div>
            ))}
        </div>
    </div>
);

const ActivityLog = ({ logs }) => (
    <div className="bg-white p-4 rounded-lg shadow-md">
        <h3 className="text-xl font-semibold mb-3 text-gray-700">Activity Log</h3>
        <div className="space-y-1.5 font-mono text-xs text-gray-600 bg-gray-50 p-3 rounded-md h-96 overflow-y-auto">
            {logs.map((log, index) => (
                <div key={index} className="whitespace-pre-wrap">{log}</div>
            ))}
        </div>
    </div>
);

// --- 👑 MAIN COMPONENT (REFACTORED) ---
// --- 👑 MAIN COMPONENT (REFACTORED) ---
const RailwayVisualization = () => {
    const canvasRef = useRef(null);
    const { 
        trains, 
        logs, 
        currentTime, 
        isRunning, 
        setIsRunning, 
        initializeSimulation 
    } = useSimulationEngine();

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        drawVisualization(ctx, trains, currentTime);
    }, [trains, currentTime]);

    return (
        <div className="p-4 md:p-6 bg-gray-100 min-h-screen font-sans">
            {/* UPDATED: Container is now wider */}
            <div className="max-w-screen-xl mx-auto"> 
                <header className="text-center mb-6">
                    <h1 className="text-4xl font-bold text-gray-800">
                        Advanced Railway Traffic Simulation
                    </h1>
                    <p className="text-gray-600">
                        Visualizing AI-driven Automatic Block Signaling.
                    </p>
                </header>
                
                <SimulationControls 
                    isRunning={isRunning}
                    onToggle={() => setIsRunning(!isRunning)}
                    onReset={initializeSimulation}
                    currentTime={currentTime}
                />
                
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-3 bg-black p-4 rounded-lg shadow-md">
                        {/* UPDATED: Canvas dimensions are larger */}
                        <canvas
                            ref={canvasRef}
                            width={1200} 
                            height={800}
                            className="w-full h-auto"
                        />
                    </div>
                    <SimulationStats trains={trains} />
                    <div className="flex flex-col gap-6">
                        
                        <Legend />
                    </div>
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                    <TrainStatusPanel trains={trains} />
                    <ActivityLog logs={logs} />
                </div>
            </div>
        </div>
    );
};

export default RailwayVisualization;