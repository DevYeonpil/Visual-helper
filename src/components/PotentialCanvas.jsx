import { useMemo } from "react";
import { Vector3 } from "../models/electromagneticsModels";

function PotentialCanvas({ chargeSystem, sliceZ, axisLimit = 5 }){
    const width = 980;
    const height = 700;
    const gridResolution = 34;
    const charges = chargeSystem.getCharges();

    const toScreen = (x, y) => ({
        x: ((x + axisLimit) / (axisLimit * 2)) * width,
        y: ((axisLimit - y) / (axisLimit * 2)) * height
    });

    const createPlaneBasis = (normal) => {
        const helper = Math.abs(normal.x) > 0.82
            ? { x: 0, y: 1, z: 0 }
            : { x: 1, y: 0, z: 0 };
        const helperVector = new Vector3(helper.x, helper.y, helper.z);
        let basis1 = normal.cross(helperVector).normalized();

        if(basis1.magnitude() < 1e-12){
            basis1 = normal.cross(new Vector3(0, 0, 1)).normalized();
        }

        const basis2 = normal.cross(basis1).normalized();
        return { basis1, basis2 };
    };

    const colorForPotential = (value, maxAbs) => {
        if(maxAbs < 1e-12){
            return "rgb(248, 250, 252)";
        }

        const normalized = Math.max(-1, Math.min(1, value / maxAbs));
        const intensity = Math.abs(normalized);
        const highlight = Math.round(248 - intensity * 90);

        if(normalized >= 0){
            return `rgb(255, ${highlight}, ${highlight})`;
        }

        return `rgb(${highlight}, ${Math.round(245 - intensity * 30)}, 255)`;
    };

    const { cells, maxAbsPotential, minPotential, maxPotential } = useMemo(() => {
        const nextCells = [];
        let nextMin = Number.POSITIVE_INFINITY;
        let nextMax = Number.NEGATIVE_INFINITY;

        for(let row = 0; row < gridResolution; row += 1){
            for(let column = 0; column < gridResolution; column += 1){
                const x = -axisLimit + ((column + 0.5) / gridResolution) * axisLimit * 2;
                const y = axisLimit - ((row + 0.5) / gridResolution) * axisLimit * 2;
                const point = new Vector3(x, y, sliceZ);
                const potential = chargeSystem.calculateTotalPotentialAt(point);

                nextMin = Math.min(nextMin, potential);
                nextMax = Math.max(nextMax, potential);
                nextCells.push({ x, y, potential, row, column });
            }
        }

        return {
            cells: nextCells,
            maxAbsPotential: Math.max(Math.abs(nextMin), Math.abs(nextMax), 1e-9),
            minPotential: nextMin,
            maxPotential: nextMax
        };
    }, [axisLimit, chargeSystem, gridResolution, sliceZ]);

    const potentialBreakdown = useMemo(() => {
        return chargeSystem.calculatePotentialContributions(new Vector3(0, 0, sliceZ));
    }, [chargeSystem, sliceZ]);

    const supportedEntries = potentialBreakdown.filter((entry) => entry.supported);
    const unsupportedEntries = potentialBreakdown.filter((entry) => !entry.supported);
    const cellWidth = width / gridResolution;
    const cellHeight = height / gridResolution;

    const sourceOverlays = charges.map((charge, index) => {
        if(charge.kind === "point"){
            return {
                key: `point-${index}`,
                type: "point",
                charge,
                point: toScreen(charge.position.x, charge.position.y)
            };
        }

        if(charge.kind === "line"){
            const span = axisLimit * 1.25;
            const start = charge.position.sub(charge.direction.mul(span));
            const end = charge.position.add(charge.direction.mul(span));
            return {
                key: `line-${index}`,
                type: "line",
                start: toScreen(start.x, start.y),
                end: toScreen(end.x, end.y)
            };
        }

        if(charge.kind === "plane"){
            const { basis1, basis2 } = createPlaneBasis(charge.normal);
            const size = axisLimit * 1.15;
            const corners = [
                charge.position.add(basis1.mul(-size)).add(basis2.mul(-size)),
                charge.position.add(basis1.mul(size)).add(basis2.mul(-size)),
                charge.position.add(basis1.mul(size)).add(basis2.mul(size)),
                charge.position.add(basis1.mul(-size)).add(basis2.mul(size))
            ].map((point) => toScreen(point.x, point.y));

            return {
                key: `plane-${index}`,
                type: "plane",
                points: corners.map((point) => `${point.x},${point.y}`).join(" ")
            };
        }

        if(charge.kind === "ring" || charge.kind === "disk"){
            const { basis1, basis2 } = createPlaneBasis(charge.normal);
            const points = Array.from({ length: 64 }, (_, pointIndex) => {
                const theta = (Math.PI * 2 * pointIndex) / 64;
                const offset = basis1.mul(Math.cos(theta) * charge.radius).add(
                    basis2.mul(Math.sin(theta) * charge.radius)
                );
                const point = charge.position.add(offset);
                const screenPoint = toScreen(point.x, point.y);
                return `${screenPoint.x},${screenPoint.y}`;
            }).join(" ");

            return {
                key: `${charge.kind}-${index}`,
                type: charge.kind,
                points
            };
        }

        return null;
    }).filter(Boolean);

    return (
        <section className="graph-card field-card">
            <div className="graph-header">
                <div>
                    <h2>전위 단면 시각화</h2>
                    <span>z = {sliceZ.toFixed(2)} 평면에서 본 x-y 전위 분포</span>
                </div>
                <span className="graph-tip">붉을수록 높은 전위, 푸를수록 낮은 전위입니다.</span>
            </div>

            <div className="plot-shell potential-shell">
                <svg
                    className="field-svg"
                    width={width}
                    height={height}
                    viewBox={`0 0 ${width} ${height}`}
                    role="img"
                    aria-label="Electric potential slice visualization"
                >
                    <rect x="0" y="0" width={width} height={height} fill="#ffffff" />

                    {cells.map((cell) => (
                        <rect
                            key={`cell-${cell.row}-${cell.column}`}
                            x={cell.column * cellWidth}
                            y={cell.row * cellHeight}
                            width={cellWidth + 0.35}
                            height={cellHeight + 0.35}
                            fill={colorForPotential(cell.potential, maxAbsPotential)}
                            className="potential-cell"
                        />
                    ))}

                    <line x1="0" y1={height / 2} x2={width} y2={height / 2} className="potential-axis" />
                    <line x1={width / 2} y1="0" x2={width / 2} y2={height} className="potential-axis" />
                    <text x={width - 18} y={height / 2 - 10} className="axis-label">x</text>
                    <text x={width / 2 + 10} y="22" className="axis-label">y</text>

                    {sourceOverlays.map((overlay) => {
                        if(overlay.type === "point"){
                            return (
                                <circle
                                    key={overlay.key}
                                    cx={overlay.point.x}
                                    cy={overlay.point.y}
                                    r="9"
                                    className={overlay.charge.q >= 0 ? "potential-point positive-charge" : "potential-point negative-charge"}
                                />
                            );
                        }

                        if(overlay.type === "line"){
                            return (
                                <line
                                    key={overlay.key}
                                    x1={overlay.start.x}
                                    y1={overlay.start.y}
                                    x2={overlay.end.x}
                                    y2={overlay.end.y}
                                    className="potential-line"
                                />
                            );
                        }

                        if(overlay.type === "plane"){
                            return <polygon key={overlay.key} points={overlay.points} className="potential-plane" />;
                        }

                        if(overlay.type === "ring"){
                            return <polyline key={overlay.key} points={overlay.points} className="potential-ring" />;
                        }

                        return <polygon key={overlay.key} points={overlay.points} className="potential-disk" />;
                    })}
                </svg>
            </div>

            <div className="potential-legend">
                <div className="potential-swatch negative" />
                <span>낮은 전위</span>
                <div className="potential-swatch neutral" />
                <span>0 부근</span>
                <div className="potential-swatch positive" />
                <span>높은 전위</span>
            </div>

            <div className="result-panel">
                <div className="result-header">
                    <h3>전위 요약</h3>
                    <span>
                        min {minPotential.toFixed(6)} · max {maxPotential.toFixed(6)} · |V|max {maxAbsPotential.toFixed(6)}
                    </span>
                </div>

                <div className="result-total potential-total">
                    <div>
                        <strong>지원 전하</strong>
                        <span>{supportedEntries.length}개</span>
                    </div>
                    <span>점전하, 고리 전하, 원판 전하의 절대 전위를 합산합니다.</span>
                </div>

                {unsupportedEntries.length > 0 && (
                    <div className="potential-note">
                        무한 선전하와 무한 면전하는 절대 전위가 발산하므로 현재 전위 합산에서 제외했습니다.
                    </div>
                )}

                <ul className="result-list">
                    {supportedEntries.map((entry, index) => (
                        <li key={`${entry.charge.getName()}-${index}`}>
                            <div className="result-line">
                                <strong>지원</strong>
                                <span>{entry.charge.getName()}</span>
                            </div>
                            <div className="result-vector">
                                <span>원점 기준 V = {entry.potential.toFixed(6)}</span>
                                <span>slice z = {sliceZ.toFixed(2)}</span>
                            </div>
                        </li>
                    ))}
                    {unsupportedEntries.map((entry, index) => (
                        <li key={`unsupported-${entry.charge.getName()}-${index}`}>
                            <div className="result-line">
                                <strong>제외</strong>
                                <span>{entry.charge.getName()}</span>
                            </div>
                            <div className="result-vector">
                                <span>절대 전위 발산 모델</span>
                                <span>전기장 시각화는 계속 지원됩니다.</span>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}

export default PotentialCanvas;
