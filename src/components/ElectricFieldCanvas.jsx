import { useRef, useState } from "react";
import { Vector3 } from "../models/electromagneticsModels";

function ElectricFieldCanvas({ chargeSystem, observationPoint, axisLimit = 5 }){
    const width = 980;
    const height = 700;
    const dragStateRef = useRef({
        active: false,
        x: 0,
        y: 0
    });

    const [camera, setCamera] = useState({
        yaw: -0.9,
        pitch: 0.55,
        zoom: 1
    });

    const point = new Vector3(observationPoint.x, observationPoint.y, observationPoint.z);
    const charges = chargeSystem.getCharges();
    const individualFields = chargeSystem.calculateIndividualFields(point);
    const totalField = chargeSystem.calculateTotalFieldAt(point);

    const rotatePoint = (inputPoint) => {
        const cosYaw = Math.cos(camera.yaw);
        const sinYaw = Math.sin(camera.yaw);
        const cosPitch = Math.cos(camera.pitch);
        const sinPitch = Math.sin(camera.pitch);

        const x1 = cosYaw * inputPoint.x + sinYaw * inputPoint.z;
        const z1 = -sinYaw * inputPoint.x + cosYaw * inputPoint.z;
        const y2 = cosPitch * inputPoint.y - sinPitch * z1;
        const z2 = sinPitch * inputPoint.y + cosPitch * z1;

        return {
            x: x1,
            y: y2,
            z: z2
        };
    };

    const projectPoint = (inputPoint) => {
        const rotated = rotatePoint(inputPoint);
        const sceneScale = 34 * camera.zoom;
        const cameraDistance = axisLimit * 5.5;
        const perspective = cameraDistance / Math.max(0.8, cameraDistance - rotated.z);

        return {
            x: width / 2 + rotated.x * sceneScale * perspective,
            y: height / 2 - rotated.y * sceneScale * perspective,
            depth: rotated.z
        };
    };

    const arrowHeadPoints = (start, end, size = 18) => {
        const angle = Math.atan2(end.y - start.y, end.x - start.x);
        const left = {
            x: end.x - size * Math.cos(angle - Math.PI / 6),
            y: end.y - size * Math.sin(angle - Math.PI / 6)
        };
        const right = {
            x: end.x - size * Math.cos(angle + Math.PI / 6),
            y: end.y - size * Math.sin(angle + Math.PI / 6)
        };

        return `${end.x},${end.y} ${left.x},${left.y} ${right.x},${right.y}`;
    };

    const formatVector = (vector) => `(${vector.x.toFixed(3)}, ${vector.y.toFixed(3)}, ${vector.z.toFixed(3)})`;

    const maxFieldMagnitude = Math.max(
        ...individualFields.map(([, field]) => field.magnitude()),
        totalField.magnitude(),
        1e-9
    );

    const visibleFieldVector = (field, minimumLength = 1.15, variableLength = 2.8) => {
        const magnitude = field.magnitude();

        if(magnitude < 1e-12){
            return new Vector3(0, 0, 0);
        }

        const ratio = Math.max(0.08, Math.min(1, magnitude / maxFieldMagnitude));
        const displayLength = minimumLength + ratio * variableLength;
        return field.normalized().mul(displayLength);
    };

    const applyCameraPreset = (preset) => {
        setCamera((previousCamera) => {
            if(preset === "front"){
                return { ...previousCamera, yaw: -0.9, pitch: 0.55, zoom: 1 };
            }

            if(preset === "top"){
                return { ...previousCamera, yaw: -0.05, pitch: 1.2, zoom: 0.95 };
            }

            if(preset === "side"){
                return { ...previousCamera, yaw: -1.7, pitch: 0.15, zoom: 1 };
            }

            return { ...previousCamera, yaw: -0.9, pitch: 0.55, zoom: 1 };
        });
    };

    const dragStart = (event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        dragStateRef.current.active = true;
        dragStateRef.current.x = event.clientX;
        dragStateRef.current.y = event.clientY;
    };

    const dragMove = (event) => {
        if(!dragStateRef.current.active){
            return;
        }

        const dx = event.clientX - dragStateRef.current.x;
        const dy = event.clientY - dragStateRef.current.y;

        dragStateRef.current.x = event.clientX;
        dragStateRef.current.y = event.clientY;

        setCamera((previousCamera) => ({
            ...previousCamera,
            yaw: previousCamera.yaw + dx * 0.01,
            pitch: Math.max(-1.35, Math.min(1.35, previousCamera.pitch + dy * 0.01))
        }));
    };

    const dragEnd = (event) => {
        dragStateRef.current.active = false;

        try{
            event.currentTarget.releasePointerCapture(event.pointerId);
        }
        catch{
            // Pointer capture may already be released.
        }
    };

    const zoomScene = (event) => {
        event.preventDefault();

        setCamera((previousCamera) => ({
            ...previousCamera,
            zoom: Math.max(0.68, Math.min(1.65, previousCamera.zoom - event.deltaY * 0.001))
        }));
    };

    const createPlaneBasis = (normal) => {
        const helper = Math.abs(normal.dot(new Vector3(1, 0, 0))) > 0.85
            ? new Vector3(0, 1, 0)
            : new Vector3(1, 0, 0);
        const basis1 = normal.cross(helper).normalized();
        const basis2 = normal.cross(basis1).normalized();

        return { basis1, basis2 };
    };

    const buildBoxEdges = () => {
        const corners = [
            new Vector3(-axisLimit, -axisLimit, -axisLimit),
            new Vector3(axisLimit, -axisLimit, -axisLimit),
            new Vector3(axisLimit, axisLimit, -axisLimit),
            new Vector3(-axisLimit, axisLimit, -axisLimit),
            new Vector3(-axisLimit, -axisLimit, axisLimit),
            new Vector3(axisLimit, -axisLimit, axisLimit),
            new Vector3(axisLimit, axisLimit, axisLimit),
            new Vector3(-axisLimit, axisLimit, axisLimit)
        ];

        const edges = [
            [0, 1], [1, 2], [2, 3], [3, 0],
            [4, 5], [5, 6], [6, 7], [7, 4],
            [0, 4], [1, 5], [2, 6], [3, 7]
        ];

        return edges.map(([startIndex, endIndex]) => {
            const start = projectPoint(corners[startIndex]);
            const end = projectPoint(corners[endIndex]);

            return {
                start,
                end,
                depth: (start.depth + end.depth) / 2
            };
        }).sort((left, right) => left.depth - right.depth);
    };

    const buildLineSource = (charge) => {
        const span = axisLimit * 1.25;
        const startPoint = charge.position.sub(charge.direction.mul(span));
        const endPoint = charge.position.add(charge.direction.mul(span));
        const start = projectPoint(startPoint);
        const end = projectPoint(endPoint);

        return {
            start,
            end,
            depth: (start.depth + end.depth) / 2
        };
    };

    const buildPlaneSource = (charge) => {
        const { basis1, basis2 } = createPlaneBasis(charge.normal);
        const size = axisLimit * 1.1;
        const corners = [
            charge.position.add(basis1.mul(-size)).add(basis2.mul(-size)),
            charge.position.add(basis1.mul(size)).add(basis2.mul(-size)),
            charge.position.add(basis1.mul(size)).add(basis2.mul(size)),
            charge.position.add(basis1.mul(-size)).add(basis2.mul(size))
        ];
        const projectedCorners = corners.map(projectPoint);
        const depth = projectedCorners.reduce((sum, corner) => sum + corner.depth, 0) / projectedCorners.length;

        return {
            corners: projectedCorners,
            depth
        };
    };

    const buildCircleOutline = (charge, segments = 64) => {
        const { basis1, basis2 } = createPlaneBasis(charge.normal);
        const points = Array.from({ length: segments }, (_, index) => {
            const theta = (Math.PI * 2 * index) / segments;
            const offset = basis1.mul(Math.cos(theta) * charge.radius).add(
                basis2.mul(Math.sin(theta) * charge.radius)
            );

            return charge.position.add(offset);
        });
        const projectedPoints = points.map(projectPoint);
        const depth = projectedPoints.reduce((sum, current) => sum + current.depth, 0) / projectedPoints.length;

        return {
            points: projectedPoints,
            depth
        };
    };

    const buildPointSource = (charge) => {
        const projected = projectPoint(charge.position);
        const radius = Math.max(8, 17 - (projected.depth + axisLimit) * 0.55);

        return {
            point: projected,
            radius,
            depth: projected.depth
        };
    };

    const sourceRenderables = charges.map((charge) => {
        if(charge.kind === "line"){
            return {
                charge,
                type: "line",
                ...buildLineSource(charge)
            };
        }

        if(charge.kind === "plane"){
            return {
                charge,
                type: "plane",
                ...buildPlaneSource(charge)
            };
        }

        if(charge.kind === "ring"){
            return {
                charge,
                type: "ring",
                ...buildCircleOutline(charge)
            };
        }

        if(charge.kind === "disk"){
            return {
                charge,
                type: "disk",
                ...buildCircleOutline(charge)
            };
        }

        return {
            charge,
            type: "point",
            ...buildPointSource(charge)
        };
    }).sort((left, right) => left.depth - right.depth);

    const axisOrigin = projectPoint(new Vector3(0, 0, 0));
    const axisX = projectPoint(new Vector3(axisLimit * 1.18, 0, 0));
    const axisY = projectPoint(new Vector3(0, axisLimit * 1.18, 0));
    const axisZ = projectPoint(new Vector3(0, 0, axisLimit * 1.18));
    const observationScreen = projectPoint(point);
    const observationSize = Math.max(10, 15 - observationScreen.depth * 0.35);

    const fieldRenderables = individualFields.map(([charge, field], index) => {
        const endPoint = point.add(visibleFieldVector(field));
        const start = projectPoint(point);
        const end = projectPoint(endPoint);

        return {
            charge,
            field,
            index,
            start,
            end,
            label: `E${index + 1}`,
            color: index % 3 === 0 ? "#2563eb" : index % 3 === 1 ? "#0f766e" : "#f97316"
        };
    });

    const totalFieldArrow = (() => {
        const endPoint = point.add(visibleFieldVector(totalField, 1.4, 3.4));
        const start = projectPoint(point);
        const end = projectPoint(endPoint);

        return {
            start,
            end,
            color: "#7c3aed"
        };
    })();

    const fieldSummary = individualFields.length === 0
        ? "아직 배치된 전하가 없습니다. 왼쪽 설명에서 전하를 추가해보세요."
        : `관측점 P = ${formatVector(point)} 에서 각 전기장과 합성 전기장을 계산했습니다.`;

    return (
        <section className="graph-card field-card">
            <div className="graph-header">
                <div>
                    <h2>3D 전기장 벡터</h2>
                    <span>x, y, z: -{axisLimit} ~ {axisLimit}</span>
                </div>
                <span className="graph-tip">마우스로 드래그해 회전하고, 휠로 확대·축소할 수 있습니다.</span>
            </div>

            <div className="scene-toolbar">
                <button className="small-button" onClick={() => applyCameraPreset("front")}>
                    초기 시점
                </button>
                <button className="small-button" onClick={() => applyCameraPreset("side")}>
                    옆면
                </button>
                <button className="small-button" onClick={() => applyCameraPreset("top")}>
                    윗면
                </button>
                <span className="scene-readout">
                    yaw {camera.yaw.toFixed(2)} · pitch {camera.pitch.toFixed(2)} · zoom {camera.zoom.toFixed(2)}
                </span>
            </div>

            <div
                className="plot-shell scene-shell"
                onPointerMove={dragMove}
                onPointerUp={dragEnd}
                onPointerLeave={dragEnd}
                onWheel={zoomScene}
            >
                <svg
                    className="field-svg"
                    width={width}
                    height={height}
                    viewBox={`0 0 ${width} ${height}`}
                    onPointerDown={dragStart}
                    onDoubleClick={() => applyCameraPreset("front")}
                    role="img"
                    aria-label="3D electric field visualization"
                >
                    <defs>
                        <linearGradient id="sceneBackground" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#ffffff" />
                            <stop offset="100%" stopColor="#eef5ff" />
                        </linearGradient>
                        <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
                            <feDropShadow dx="0" dy="7" stdDeviation="9" floodColor="#0f172a" floodOpacity="0.16" />
                        </filter>
                    </defs>

                    <rect x="0" y="0" width={width} height={height} fill="url(#sceneBackground)" />

                    {buildBoxEdges().map((edge, index) => (
                        <line
                            key={`edge-${index}`}
                            x1={edge.start.x}
                            y1={edge.start.y}
                            x2={edge.end.x}
                            y2={edge.end.y}
                            className="box-edge"
                        />
                    ))}

                    <line x1={axisOrigin.x} y1={axisOrigin.y} x2={axisX.x} y2={axisX.y} className="axis-line axis-x" />
                    <line x1={axisOrigin.x} y1={axisOrigin.y} x2={axisY.x} y2={axisY.y} className="axis-line axis-y" />
                    <line x1={axisOrigin.x} y1={axisOrigin.y} x2={axisZ.x} y2={axisZ.y} className="axis-line axis-z" />
                    <text x={axisX.x + 6} y={axisX.y + 4} className="axis-label">x</text>
                    <text x={axisY.x - 6} y={axisY.y + 4} className="axis-label">y</text>
                    <text x={axisZ.x + 6} y={axisZ.y - 6} className="axis-label">z</text>

                    {sourceRenderables.map((renderable, index) => {
                        if(renderable.type === "plane"){
                            const points = renderable.corners.map((corner) => `${corner.x},${corner.y}`).join(" ");

                            return <polygon key={`plane-${index}`} points={points} className="plane-charge" />;
                        }

                        if(renderable.type === "line"){
                            return (
                                <g key={`line-${index}`}>
                                    <line
                                        x1={renderable.start.x}
                                        y1={renderable.start.y}
                                        x2={renderable.end.x}
                                        y2={renderable.end.y}
                                        className="line-charge"
                                    />
                                    <circle cx={renderable.start.x} cy={renderable.start.y} r="4" className="line-end-cap" />
                                    <circle cx={renderable.end.x} cy={renderable.end.y} r="4" className="line-end-cap" />
                                </g>
                            );
                        }

                        if(renderable.type === "ring"){
                            const points = renderable.points.map((item) => `${item.x},${item.y}`).join(" ");

                            return <polyline key={`ring-${index}`} points={points} className="ring-charge" />;
                        }

                        if(renderable.type === "disk"){
                            const points = renderable.points.map((item) => `${item.x},${item.y}`).join(" ");

                            return <polygon key={`disk-${index}`} points={points} className="disk-charge" />;
                        }

                        const { charge, point: sourcePoint, radius: pointRadius } = renderable;

                        return (
                            <g key={`point-${index}`} filter="url(#softShadow)">
                                <circle
                                    cx={sourcePoint.x}
                                    cy={sourcePoint.y}
                                    r={pointRadius}
                                    className={charge.q >= 0 ? "positive-charge" : "negative-charge"}
                                />
                                <text
                                    x={sourcePoint.x}
                                    y={sourcePoint.y + 5}
                                    textAnchor="middle"
                                    className="charge-label"
                                >
                                    {charge.q >= 0 ? "+" : "-"}
                                </text>
                            </g>
                        );
                    })}

                    <g filter="url(#softShadow)">
                        <polygon
                            points={`${observationScreen.x},${observationScreen.y - observationSize} ${observationScreen.x - observationSize * 0.75},${observationScreen.y + observationSize * 0.65} ${observationScreen.x + observationSize * 0.75},${observationScreen.y + observationSize * 0.65}`}
                            className="observation-point"
                        />
                        <text
                            x={observationScreen.x}
                            y={observationScreen.y + observationSize * 1.25}
                            textAnchor="middle"
                            className="observation-label"
                        >
                            P
                        </text>
                    </g>

                    {fieldRenderables.map((item) => (
                        <g key={`field-${item.index}`} filter="url(#softShadow)">
                            <line
                                x1={item.start.x}
                                y1={item.start.y}
                                x2={item.end.x}
                                y2={item.end.y}
                                className="field-arrow-outline"
                            />
                            <line
                                x1={item.start.x}
                                y1={item.start.y}
                                x2={item.end.x}
                                y2={item.end.y}
                                className="field-arrow"
                                style={{ stroke: item.color }}
                            />
                            <polygon
                                points={arrowHeadPoints(item.start, item.end, 20)}
                                className="field-arrow-head-outline"
                            />
                            <polygon
                                points={arrowHeadPoints(item.start, item.end, 18)}
                                className="field-arrow-head"
                                style={{ fill: item.color }}
                            />
                            <text x={item.end.x + 8} y={item.end.y - 8} className="field-label">
                                {item.label}
                            </text>
                        </g>
                    ))}

                    <g filter="url(#softShadow)">
                        <line
                            x1={totalFieldArrow.start.x}
                            y1={totalFieldArrow.start.y}
                            x2={totalFieldArrow.end.x}
                            y2={totalFieldArrow.end.y}
                            className="field-arrow-outline total-arrow-outline"
                        />
                        <line
                            x1={totalFieldArrow.start.x}
                            y1={totalFieldArrow.start.y}
                            x2={totalFieldArrow.end.x}
                            y2={totalFieldArrow.end.y}
                            className="field-arrow total-arrow"
                            style={{ stroke: totalFieldArrow.color }}
                        />
                        <polygon
                            points={arrowHeadPoints(totalFieldArrow.start, totalFieldArrow.end, 22)}
                            className="field-arrow-head-outline"
                        />
                        <polygon
                            points={arrowHeadPoints(totalFieldArrow.start, totalFieldArrow.end, 20)}
                            className="field-arrow-head total-head"
                            style={{ fill: totalFieldArrow.color }}
                        />
                        <text x={totalFieldArrow.end.x + 8} y={totalFieldArrow.end.y - 8} className="field-label total-label">
                            E_total
                        </text>
                    </g>
                </svg>
            </div>

            <div className="result-panel">
                <div className="result-header">
                    <h3>계산 결과</h3>
                    <span>{fieldSummary}</span>
                </div>

                {individualFields.length === 0 ? (
                    <p className="result-empty">전하를 추가하면 각 전기장과 합성 전기장을 여기에서 보여줍니다.</p>
                ) : (
                    <ul className="result-list">
                        {individualFields.map(([charge, field], index) => (
                            <li key={`${charge.getName()}-${index}`}>
                                <div className="result-line">
                                    <strong>E{index + 1}</strong>
                                    <span>{charge.getName()}</span>
                                </div>
                                <div className="result-vector">
                                    <span>{formatVector(field)}</span>
                                    <span>|E| = {field.magnitude().toFixed(6)}</span>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}

                <div className="result-total">
                    <div>
                        <strong>E_total</strong>
                        <span>{formatVector(totalField)}</span>
                    </div>
                    <span>|E_total| = {totalField.magnitude().toFixed(6)}</span>
                </div>
            </div>
        </section>
    );
}

export default ElectricFieldCanvas;
