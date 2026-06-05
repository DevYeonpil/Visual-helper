function GraphCanvas({ functions, xMin = -10, xMax = 10, yMin = -10, yMax = 10 }){
    const width = 800;
    const height = 520;
    const padding = 40;
    const sampleCount = 500;

    const graphWidth = width - padding * 2;
    const graphHeight = height - padding * 2;

    const toScreenX = (x) => {
        return padding + ((x - xMin) / (xMax - xMin)) * graphWidth;
    };

    const toScreenY = (y) => {
        return padding + ((yMax - y) / (yMax - yMin)) * graphHeight;
    };

    const createPathData = (functionObj) => {
        const points = [];

        for(let i = 0; i < sampleCount; i++){
            const ratio = i / (sampleCount - 1);
            const x = xMin + ratio * (xMax - xMin);

            if(!functionObj.isValidX(x)){
                continue;
            }

            const y = functionObj.calculateY(x);

            if(!Number.isFinite(y)){
                continue;
            }

            if(y < yMin * 3 || y > yMax * 3){
                continue;
            }

            points.push({
                x: toScreenX(x),
                y: toScreenY(y)
            });
        }

        if(points.length === 0){
            return "";
        }

        return points
            .map((point, index) => {
                if(index === 0){
                    return `M ${point.x} ${point.y}`;
                }

                return `L ${point.x} ${point.y}`;
            })
            .join(" ");
    };

    const xAxisY = toScreenY(0);
    const yAxisX = toScreenX(0);

    return (
        <section className="graph-card">
            <div className="graph-header">
                <h2>그래프</h2>
                <span>x: {xMin} ~ {xMax}, y: {yMin} ~ {yMax}</span>
            </div>

            <svg
                className="graph-svg"
                width={width}
                height={height}
                viewBox={`0 0 ${width} ${height}`}
            >
                <rect
                    x="0"
                    y="0"
                    width={width}
                    height={height}
                    className="graph-background"
                />

                {Array.from({ length: 21 }).map((_, index) => {
                    const x = padding + (index / 20) * graphWidth;

                    return (
                        <line
                            key={`v-grid-${index}`}
                            x1={x}
                            y1={padding}
                            x2={x}
                            y2={height - padding}
                            className="grid-line"
                        />
                    );
                })}

                {Array.from({ length: 21 }).map((_, index) => {
                    const y = padding + (index / 20) * graphHeight;

                    return (
                        <line
                            key={`h-grid-${index}`}
                            x1={padding}
                            y1={y}
                            x2={width - padding}
                            y2={y}
                            className="grid-line"
                        />
                    );
                })}

                {xAxisY >= padding && xAxisY <= height - padding && (
                    <line
                        x1={padding}
                        y1={xAxisY}
                        x2={width - padding}
                        y2={xAxisY}
                        className="axis-line"
                    />
                )}

                {yAxisX >= padding && yAxisX <= width - padding && (
                    <line
                        x1={yAxisX}
                        y1={padding}
                        x2={yAxisX}
                        y2={height - padding}
                        className="axis-line"
                    />
                )}

                {functions.map((functionObj, index) => (
                    <path
                        key={index}
                        d={createPathData(functionObj)}
                        className={`curve curve-${index % 5}`}
                        fill="none"
                    />
                ))}
            </svg>
        </section>
    );
}

export default GraphCanvas;