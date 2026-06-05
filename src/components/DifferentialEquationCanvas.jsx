import { createDifferentialSolution, parseDifferentialEquation } from "../models/differentialEquationModels";

function DifferentialEquationCanvas({ config }){
    const width = 980;
    const height = 700;
    const padding = 56;
    const sampleCount = 480;

    const safeXMin = Number.isFinite(config.xMin) ? config.xMin : -10;
    const safeXMax = Number.isFinite(config.xMax) ? config.xMax : 10;
    const xMin = safeXMin < safeXMax ? safeXMin : safeXMax - 1;
    const xMax = safeXMax > safeXMin ? safeXMax : safeXMin + 1;

    let solution = null;
    let parsed = null;
    let errorMessage = "";

    try{
        parsed = parseDifferentialEquation(config.equationInput);
        solution = createDifferentialSolution(config);
    }
    catch(error){
        errorMessage = error.message;
    }

    const typeLabels = {
        growth: "지수형 1계 미분방정식",
        integral: "적분형 1계 미분방정식",
        linear: "선형 1계 미분방정식",
        "second-order": "상수계수 2계 동차 미분방정식"
    };

    const samplePoints = [];

    if(solution){
        for(let index = 0; index < sampleCount; index++){
            const ratio = index / (sampleCount - 1);
            const x = xMin + ratio * (xMax - xMin);
            const y = solution.calculateY(x);

            if(Number.isFinite(y)){
                samplePoints.push({ x, y });
            }
        }
    }

    const finiteYs = samplePoints.map((point) => point.y);
    const fallbackYMin = -10;
    const fallbackYMax = 10;
    const yMinRaw = finiteYs.length > 0 ? Math.min(...finiteYs) : fallbackYMin;
    const yMaxRaw = finiteYs.length > 0 ? Math.max(...finiteYs) : fallbackYMax;
    const yPadding = Math.max(1, (yMaxRaw - yMinRaw) * 0.18);
    const yMin = yMinRaw - yPadding;
    const yMax = yMaxRaw + yPadding;

    const graphWidth = width - padding * 2;
    const graphHeight = height - padding * 2;

    const toScreenX = (x) => {
        return padding + ((x - xMin) / (xMax - xMin)) * graphWidth;
    };

    const toScreenY = (y) => {
        return padding + ((yMax - y) / (yMax - yMin || 1)) * graphHeight;
    };

    const pathData = samplePoints
        .map((point, index) => {
            const x = toScreenX(point.x);
            const y = toScreenY(point.y);
            return `${index === 0 ? "M" : "L"} ${x} ${y}`;
        })
        .join(" ");

    const graphSamples = [xMin, (xMin + xMax) / 2, 0, 1, xMax]
        .filter((value, index, array) => array.indexOf(value) === index)
        .map((x) => {
            if(!solution){
                return null;
            }

            const y = solution.calculateY(x);
            if(!Number.isFinite(y)){
                return null;
            }

            return { x, y };
        })
        .filter(Boolean);

    return (
        <section className="graph-card equation-card">
            <div className="graph-header">
                <div>
                    <h2>미분방정식 그래프</h2>
                    <span>x: {xMin} ~ {xMax}</span>
                </div>
                {solution && <span className="graph-tip">{solution.getEquation()}</span>}
            </div>

            <div className="plot-shell equation-shell">
                <svg
                    className="equation-svg"
                    width={width}
                    height={height}
                    viewBox={`0 0 ${width} ${height}`}
                    role="img"
                    aria-label="Differential equation graph"
                >
                    <defs>
                        <linearGradient id="equationBackground" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#ffffff" />
                            <stop offset="100%" stopColor="#fff8ef" />
                        </linearGradient>
                    </defs>

                    <rect x="0" y="0" width={width} height={height} fill="url(#equationBackground)" />

                    {[0.2, 0.4, 0.6, 0.8].map((ratio, index) => (
                        <line
                            key={`v-${index}`}
                            x1={padding + graphWidth * ratio}
                            y1={padding}
                            x2={padding + graphWidth * ratio}
                            y2={height - padding}
                            className="equation-guide"
                        />
                    ))}

                    {[0.2, 0.4, 0.6, 0.8].map((ratio, index) => (
                        <line
                            key={`h-${index}`}
                            x1={padding}
                            y1={padding + graphHeight * ratio}
                            x2={width - padding}
                            y2={padding + graphHeight * ratio}
                            className="equation-guide"
                        />
                    ))}

                    {0 >= xMin && 0 <= xMax && (
                        <line
                            x1={toScreenX(0)}
                            y1={padding}
                            x2={toScreenX(0)}
                            y2={height - padding}
                            className="equation-axis"
                        />
                    )}

                    {0 >= yMin && 0 <= yMax && (
                        <line
                            x1={padding}
                            y1={toScreenY(0)}
                            x2={width - padding}
                            y2={toScreenY(0)}
                            className="equation-axis"
                        />
                    )}

                    {pathData && (
                        <path
                            d={pathData}
                            className="equation-curve"
                            fill="none"
                        />
                    )}

                    {graphSamples.map((sample, index) => (
                        <circle
                            key={`sample-${index}`}
                            cx={toScreenX(sample.x)}
                            cy={toScreenY(sample.y)}
                            r="5"
                            className="equation-sample"
                        />
                    ))}

                    <text x={width - padding + 8} y={toScreenY(0) - 10} className="equation-axis-label">x</text>
                    <text x={toScreenX(0) + 10} y={padding - 12} className="equation-axis-label">y</text>
                </svg>
            </div>

            <div className="result-panel">
                <div className="result-header">
                    <h3>해석 결과</h3>
                    <span>{solution ? solution.getGeneralSolutionText() : "방정식을 해석하지 못했습니다."}</span>
                </div>

                {errorMessage ? (
                    <p className="result-empty">{errorMessage}</p>
                ) : (
                    <>
                        <ul className="result-list">
                            <li>
                                <div className="result-line">
                                    <strong>입력식</strong>
                                    <span>{config.equationInput}</span>
                                </div>
                                <div className="result-vector">
                                    <span>유형 = {typeLabels[parsed.type] ?? parsed.type}</span>
                                    <span>{solution.getEquation()}</span>
                                </div>
                            </li>
                            <li>
                                <div className="result-line">
                                    <strong>상수 설정</strong>
                                    <span>현재 적분상수 값</span>
                                </div>
                                <div className="result-vector">
                                    <span>C1 = {config.c1.toFixed(2)}</span>
                                    <span>C2 = {config.c2.toFixed(2)}</span>
                                </div>
                            </li>
                            <li>
                                <div className="result-line">
                                    <strong>표본값</strong>
                                    <span>빠른 확인용 계산값</span>
                                </div>
                                <div className="result-vector">
                                    <span>y(0) = {solution.calculateY(0).toFixed(6)}</span>
                                    <span>y(1) = {solution.calculateY(1).toFixed(6)}</span>
                                </div>
                            </li>
                        </ul>
                        <div className="result-total equation-total">
                            <div>
                                <strong>일반해</strong>
                                <span>{solution.getGeneralSolutionText()}</span>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </section>
    );
}

export default DifferentialEquationCanvas;
