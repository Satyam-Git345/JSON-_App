import React, { useState, useCallback, useEffect } from 'react';
import ReactFlow, { 
  Background, 
  Controls, 
  MiniMap,
  useNodesState,
  useEdgesState 
} from 'reactflow';
import 'reactflow/dist/style.css';

// Sample JSON for placeholder
const sampleJSON = `{
  "user": {
    "id": 1,
    "name": "John Doe",
    "address": {
      "city": "New York",
      "country": "USA"
    }
  },
  "items": [
    {"name": "item1"},
    {"name": "item2"}
  ]
}`;

function App() {
  // Store user input
  const [jsonInput, setJsonInput] = useState(sampleJSON);
  // Store any error messages
  const [error, setError] = useState('');
  // Track current theme
  const [isDark, setIsDark] = useState(false);
  // Store search query
  const [searchPath, setSearchPath] = useState('$.user.address.city');
  // Store search result message
  const [searchMessage, setSearchMessage] = useState('');
  // Track window size for responsive layout
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  
  // React Flow hooks for managing nodes and edges
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Listen for window resize to update mobile state
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Function to get color based on node type
  const getNodeColor = (type) => {
    if (type === 'object') return '#6b7fd7'; // Blue-purple for objects
    if (type === 'array') return '#5eb895'; // Teal-green for arrays
    return '#e8b44f'; // Yellow-orange for primitives
  };

  // Custom node component that matches the design
  const createNodeLabel = (label, value, type) => {
    // For primitive values, show value below label
    if (type === 'primitive' && value) {
      return (
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontWeight: '500', marginBottom: '2px' }}>{label}</div>
          <div style={{ fontSize: '11px', opacity: '0.9' }}>{value}</div>
        </div>
      );
    }
    return <div style={{ fontWeight: '500' }}>{label}</div>;
  };

  // Function to create nodes from JSON data - layout matches reference image
  const createNodesFromJSON = (data) => {
    const nodeList = [];
    const edgeList = [];
    let nodeCounter = 0;

    // Tree layout configuration
    const horizontalSpacing = 180; // Space between columns
    const verticalSpacing = 90; // Space between nodes vertically
    
    // Track positions for each level
    const levelCounters = {};

    // Recursive function to process each JSON element
    const processNode = (value, currentKey, parent, level, currentPath) => {
      const nodeId = `node-${nodeCounter++}`;
      
      // Initialize level counter
      if (!levelCounters[level]) {
        levelCounters[level] = 0;
      }
      
      // Determine node type
      let nodeType = 'primitive';
      let label = currentKey;
      let displayValue = '';

      if (value === null) {
        displayValue = 'null';
        nodeType = 'primitive';
      } else if (Array.isArray(value)) {
        nodeType = 'array';
        label = currentKey;
      } else if (typeof value === 'object') {
        nodeType = 'object';
        label = currentKey;
      } else {
        // For primitive values, show both key and value
        nodeType = 'primitive';
        displayValue = String(value);
        if (displayValue.length > 15) {
          displayValue = displayValue.substring(0, 15) + '...';
        }
      }

      // Calculate position
      const xPos = level * horizontalSpacing;
      const yPos = levelCounters[level] * verticalSpacing;
      levelCounters[level]++;

      // Create the node with styling that matches reference
      nodeList.push({
        id: nodeId,
        data: { 
          label: createNodeLabel(label, displayValue, nodeType),
          rawLabel: label,
          value: displayValue,
          fullValue: value,
          path: currentPath,
          type: nodeType
        },
        position: { x: xPos, y: yPos },
        style: {
          background: getNodeColor(nodeType),
          color: 'white',
          border: 'none',
          borderRadius: '8px',
          padding: '12px 18px',
          fontSize: '13px',
          fontWeight: '500',
          minWidth: '70px',
          textAlign: 'center',
          boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
        }
      });

      // Create edge from parent to current node
      if (parent) {
        edgeList.push({
          id: `edge-${parent}-${nodeId}`,
          source: parent,
          target: nodeId,
          type: 'smoothstep',
          style: { stroke: '#a0a0a0', strokeWidth: 2 },
          animated: false
        });
      }

      // Process children
      if (Array.isArray(value)) {
        value.forEach((item, index) => {
          processNode(item, index, nodeId, level + 1, `${currentPath}[${index}]`);
        });
      } else if (typeof value === 'object' && value !== null) {
        Object.keys(value).forEach(k => {
          processNode(value[k], k, nodeId, level + 1, `${currentPath}.${k}`);
        });
      }

      return nodeId;
    };

    // Start processing from root
    processNode(data, 'user', null, 0, '$');

    return { nodes: nodeList, edges: edgeList };
  };

  // Handle generate tree button click
  const handleGenerateTree = () => {
    try {
      // Clear previous error
      setError('');
      setSearchMessage('');
      
      // Parse JSON
      const parsedJSON = JSON.parse(jsonInput);
      
      // Generate nodes and edges
      const { nodes: newNodes, edges: newEdges } = createNodesFromJSON(parsedJSON);
      
      // Update state
      setNodes(newNodes);
      setEdges(newEdges);
    } catch (e) {
      // Show error if JSON is invalid
      setError('Invalid JSON format. Please check your input.');
      setNodes([]);
      setEdges([]);
    }
  };

  // Handle search functionality
  const handleSearch = () => {
    if (!searchPath.trim()) {
      setSearchMessage('Please enter a search path');
      return;
    }

    // Find matching node
    const matchingNode = nodes.find(node => {
      const nodePath = node.data.path || '';
      return nodePath === searchPath || nodePath.includes(searchPath);
    });

    if (matchingNode) {
      // Highlight the matching node
      const updatedNodes = nodes.map(node => {
        if (node.id === matchingNode.id) {
          return {
            ...node,
            style: {
              ...node.style,
              boxShadow: '0 0 0 3px #ff6b6b, 0 2px 8px rgba(0,0,0,0.15)'
            }
          };
        }
        return {
          ...node,
          style: {
            ...node.style,
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
          }
        };
      });
      
      setNodes(updatedNodes);
      setSearchMessage('Match found!');
    } else {
      setSearchMessage('No match found');
    }
  };

  // Toggle theme
  const toggleTheme = () => {
    setIsDark(!isDark);
  };

  return (
    <div style={{
      width: '100%',
      height: '100vh',
      background: isDark ? '#1a1a1a' : '#e8e8e8',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      padding: isMobile ? '10px' : '40px 60px',
      boxSizing: 'border-box',
      overflow: 'hidden'
    }}>
      {/* Main container */}
      <div style={{
        background: isDark ? '#2d2d2d' : 'white',
        borderRadius: '16px',
        padding: isMobile ? '15px' : '40px',
        height: '100%',
        boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
        overflow: 'hidden'
      }}>
        {/* Header with title and theme toggle */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: isMobile ? '15px' : '30px',
          flexShrink: 0
        }}>
          <h1 style={{
            fontSize: isMobile ? '20px' : '36px',
            fontWeight: '700',
            color: isDark ? '#fff' : '#69e90eff',
            margin: 0,
            letterSpacing: '-0.5px'
          }}>
            JSON Visualize
          </h1>
          
          {/* Theme toggle */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ 
              color: isDark ? '#bbb' : '#666', 
              fontSize: isMobile ? '12px' : '15px',
              fontWeight: '500',
              display: isMobile ? 'none' : 'block'
            }}>
              Dark/Light
            </span>
            <button
              onClick={toggleTheme}
              style={{
                width: '52px',
                height: '28px',
                borderRadius: '14px',
                background: isDark ? '#4a4a4a' : '#d1d1d1',
                border: 'none',
                cursor: 'pointer',
                position: 'relative',
                transition: 'background 0.3s',
                flexShrink: 0
              }}
            >
              <div style={{
                width: '22px',
                height: '22px',
                borderRadius: '50%',
                background: 'white',
                position: 'absolute',
                top: '3px',
                left: isDark ? '27px' : '3px',
                transition: 'left 0.3s',
                boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
              }} />
            </button>
          </div>
        </div>

        {/* Content area with two columns */}
        <div style={{
          display: 'flex',
          gap: isMobile ? '15px' : '30px',
          flex: 1,
          minHeight: 0,
          flexDirection: isMobile ? 'column' : 'row',
          overflow: 'hidden'
        }}>
          {/* Left column - JSON input */}
          <div style={{ 
            flex: isMobile ? '0 0 auto' : '0 0 420px', 
            display: 'flex', 
            flexDirection: 'column',
            minHeight: 0,
            maxHeight: isMobile ? '40%' : 'none'
          }}>
            <label style={{
              fontSize: isMobile ? '13px' : '15px',
              color: isDark ? '#bbb' : '#666',
              marginBottom: '12px',
              fontWeight: '500'
            }}>
              Paste or type JSON data
            </label>
            
            <textarea
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              style={{
                flex: 1,
                padding: isMobile ? '12px' : '16px',
                fontSize: isMobile ? '11px' : '13px',
                fontFamily: '"Courier New", monospace',
                border: `1px solid ${isDark ? '#444' : '#d8d8d8'}`,
                borderRadius: '10px',
                resize: 'none',
                background: isDark ? '#1a1a1a' : '#fafafa',
                color: isDark ? '#e0e0e0' : '#2a2a2a',
                lineHeight: '1.6',
                outline: 'none',
                boxSizing: 'border-box',
                minHeight: isMobile ? '150px' : '0'
              }}
            />
            
            {/* Error message */}
            {error && (
              <div style={{
                color: '#e74c3c',
                fontSize: isMobile ? '11px' : '13px',
                marginTop: '10px',
                fontWeight: '500'
              }}>
                {error}
              </div>
            )}
            
            {/* Generate Tree button */}
            <button
              onClick={handleGenerateTree}
              style={{
                marginTop: '16px',
                padding: isMobile ? '10px' : '14px',
                background: '#3b82f6',
                color: 'white',
                border: 'none',
                borderRadius: '10px',
                fontSize: isMobile ? '13px' : '15px',
                fontWeight: '600',
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(59,130,246,0.3)',
                transition: 'transform 0.1s'
              }}
              onMouseDown={(e) => e.target.style.transform = 'scale(0.98)'}
              onMouseUp={(e) => e.target.style.transform = 'scale(1)'}
            >
              Generate Tree
            </button>
          </div>

          {/* Right column - Tree visualization */}
          <div style={{ 
            flex: 1, 
            display: 'flex', 
            flexDirection: 'column',
            minHeight: 0,
            overflow: 'hidden'
          }}>
            {/* Search bar */}
            <div style={{ marginBottom: '16px', flexShrink: 0 }}>
              <div style={{ display: 'flex', gap: '12px', flexWrap: isMobile ? 'wrap' : 'nowrap' }}>
                <input
                  type="text"
                  value={searchPath}
                  onChange={(e) => setSearchPath(e.target.value)}
                  placeholder="$.user.address.city"
                  style={{
                    flex: 1,
                    padding: isMobile ? '10px 12px' : '12px 16px',
                    fontSize: isMobile ? '12px' : '14px',
                    border: `1px solid ${isDark ? '#444' : '#d8d8d8'}`,
                    borderRadius: '10px',
                    background: isDark ? '#1a1a1a' : 'white',
                    color: isDark ? '#e0e0e0' : '#2a2a2a',
                    outline: 'none',
                    boxSizing: 'border-box',
                    minWidth: isMobile ? '100%' : '0'
                  }}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') handleSearch();
                  }}
                />
                <button
                  onClick={handleSearch}
                  style={{
                    padding: isMobile ? '10px 20px' : '12px 32px',
                    background: '#3b82f6',
                    color: 'white',
                    border: 'none',
                    borderRadius: '10px',
                    fontSize: isMobile ? '13px' : '15px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    boxShadow: '0 2px 8px rgba(59,130,246,0.3)',
                    transition: 'transform 0.1s',
                    width: isMobile ? '100%' : 'auto'
                  }}
                  onMouseDown={(e) => e.target.style.transform = 'scale(0.98)'}
                  onMouseUp={(e) => e.target.style.transform = 'scale(1)'}
                >
                  Search
                </button>
              </div>
              
              {/* Search result message */}
              {searchMessage && (
                <div style={{
                  fontSize: isMobile ? '11px' : '13px',
                  marginTop: '8px',
                  fontWeight: '500',
                  color: searchMessage.includes('found!') ? '#10b981' : '#ef4444'
                }}>
                  {searchMessage}
                </div>
              )}
            </div>

            {/* React Flow visualization area */}
            <div style={{
              flex: 1,
              background: isDark ? '#1a1a1a' : '#f8f9fa',
              borderRadius: '12px',
              border: `1px solid ${isDark ? '#444' : '#e0e0e0'}`,
              overflow: 'hidden',
              minHeight: isMobile ? '300px' : '0'
            }}>
              <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                fitView
                fitViewOptions={{ padding: 0.2 }}
                minZoom={0.2}
                maxZoom={2}
              >
                <Background 
                  color={isDark ? '#333' : '#ddd'} 
                  gap={16}
                  size={1}
                />
                <Controls 
                  style={{
                    background: isDark ? '#2d2d2d' : 'white',
                    border: `1px solid ${isDark ? '#444' : '#ddd'}`,
                    borderRadius: '8px'
                  }}
                />
              </ReactFlow>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;