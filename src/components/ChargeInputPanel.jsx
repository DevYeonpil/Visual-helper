import { useState } from "react";
import {
    DiskCharge3D,
    LineCharge3D,
    PlaneCharge3D,
    PointCharge3D,
    RingCharge3D
} from "../models/electromagneticsModels";

function ChargeInputPanel({
    charges,
    observationPoint,
    potentialSliceZ,
    viewMode,
    onObservationPointChange,
    onPotentialSliceZChange,
    onViewModeChange,
    onAddCharge,
    onRemoveCharge,
    onClearCharges
}){
    const [chargeType, setChargeType] = useState("point");
    const [strength, setStrength] = useState("2");
    const [x, setX] = useState("-1.5");
    const [y, setY] = useState("0");
    const [z, setZ] = useState("0");
    const [dx, setDx] = useState("0");
    const [dy, setDy] = useState("0");
    const [dz, setDz] = useState("1");
    const [radius, setRadius] = useState("1.4");
    const [k, setK] = useState("1");
    const [obsX, setObsX] = useState(String(observationPoint.x));
    const [obsY, setObsY] = useState(String(observationPoint.y));
    const [obsZ, setObsZ] = useState(String(observationPoint.z));
    const [sliceZInput, setSliceZInput] = useState(String(potentialSliceZ));
    const [errorMessage, setErrorMessage] = useState("");

    const parseNumber = (value, label) => {
        const parsed = Number(value);

        if(Number.isNaN(parsed)){
            throw new Error(`${label} 값을 숫자로 입력해주세요.`);
        }

        return parsed;
    };

    const applyObservationPoint = () => {
        try{
            onObservationPointChange({
                x: parseNumber(obsX, "관측점 x"),
                y: parseNumber(obsY, "관측점 y"),
                z: parseNumber(obsZ, "관측점 z")
            });
            setErrorMessage("");
        }
        catch(error){
            setErrorMessage(error.message);
        }
    };

    const applyPotentialSlice = () => {
        try{
            onPotentialSliceZChange(parseNumber(sliceZInput, "전위 단면 z"));
            setErrorMessage("");
        }
        catch(error){
            setErrorMessage(error.message);
        }
    };

    const handleAddCharge = () => {
        try{
            const nextStrength = parseNumber(strength, "전하 세기");
            const nextX = parseNumber(x, "x");
            const nextY = parseNumber(y, "y");
            const nextZ = parseNumber(z, "z");
            const nextK = parseNumber(k, "상수 k");
            const nextRadius = parseNumber(radius, "반지름 r");
            let nextCharge;

            if(chargeType === "point"){
                nextCharge = new PointCharge3D(nextStrength, nextX, nextY, nextZ, nextK);
            }
            else if(chargeType === "line"){
                nextCharge = new LineCharge3D(
                    nextStrength,
                    nextX,
                    nextY,
                    nextZ,
                    parseNumber(dx, "방향 dx"),
                    parseNumber(dy, "방향 dy"),
                    parseNumber(dz, "방향 dz"),
                    nextK
                );
            }
            else if(chargeType === "plane"){
                nextCharge = new PlaneCharge3D(
                    nextStrength,
                    nextX,
                    nextY,
                    nextZ,
                    parseNumber(dx, "법선 nx"),
                    parseNumber(dy, "법선 ny"),
                    parseNumber(dz, "법선 nz"),
                    nextK
                );
            }
            else if(chargeType === "ring"){
                nextCharge = new RingCharge3D(
                    nextStrength,
                    nextX,
                    nextY,
                    nextZ,
                    parseNumber(dx, "법선 nx"),
                    parseNumber(dy, "법선 ny"),
                    parseNumber(dz, "법선 nz"),
                    nextRadius,
                    nextK
                );
            }
            else{
                nextCharge = new DiskCharge3D(
                    nextStrength,
                    nextX,
                    nextY,
                    nextZ,
                    parseNumber(dx, "법선 nx"),
                    parseNumber(dy, "법선 ny"),
                    parseNumber(dz, "법선 nz"),
                    nextRadius,
                    nextK
                );
            }

            onAddCharge(nextCharge);
            setErrorMessage("");
        }
        catch(error){
            setErrorMessage(error.message);
        }
    };

    const loadExample = () => {
        onClearCharges();
        onAddCharge(new PointCharge3D(2.0, -1.8, 0.0, 0.0, 1.0));
        onAddCharge(new PointCharge3D(-1.5, 1.6, 0.0, 0.2, 1.0));
        onAddCharge(new LineCharge3D(0.8, 0.0, -1.7, 0.0, 0.0, 0.0, 1.0, 1.0));
        onAddCharge(new PlaneCharge3D(0.35, 0.0, 0.0, -1.3, 0.0, 0.0, 1.0, 1.0));
        onAddCharge(new RingCharge3D(1.9, 0.0, 1.9, 0.0, 0.0, 1.0, 0.0, 1.1, 1.0));
        onAddCharge(new DiskCharge3D(0.42, 0.0, 0.0, 1.6, 0.0, 0.0, 1.0, 1.35, 1.0));
        onObservationPointChange({
            x: 1.0,
            y: 1.5,
            z: 0.5
        });
        onPotentialSliceZChange(0);
        setObsX("1");
        setObsY("1.5");
        setObsZ("0.5");
        setSliceZInput("0");
        setErrorMessage("");
    };

    const renderChargeInputs = () => {
        const isPoint = chargeType === "point";
        const isLine = chargeType === "line";
        const isPlane = chargeType === "plane";
        const isRing = chargeType === "ring";
        const isDisk = chargeType === "disk";

        return (
            <>
                <label className="input-row">
                    <span>{isPoint ? "전하 q" : isLine ? "선전하 밀도 λ" : isPlane ? "면전하 밀도 σ" : isRing ? "총전하 Q" : "면전하 밀도 σ"}</span>
                    <input value={strength} onChange={(event) => setStrength(event.target.value)} />
                </label>
                <label className="input-row">
                    <span>중심 x0</span>
                    <input value={x} onChange={(event) => setX(event.target.value)} />
                </label>
                <label className="input-row">
                    <span>중심 y0</span>
                    <input value={y} onChange={(event) => setY(event.target.value)} />
                </label>
                <label className="input-row">
                    <span>중심 z0</span>
                    <input value={z} onChange={(event) => setZ(event.target.value)} />
                </label>

                {!isPoint && (
                    <>
                        <label className="input-row">
                            <span>{isLine ? "방향 dx" : "법선 nx"}</span>
                            <input value={dx} onChange={(event) => setDx(event.target.value)} />
                        </label>
                        <label className="input-row">
                            <span>{isLine ? "방향 dy" : "법선 ny"}</span>
                            <input value={dy} onChange={(event) => setDy(event.target.value)} />
                        </label>
                        <label className="input-row">
                            <span>{isLine ? "방향 dz" : "법선 nz"}</span>
                            <input value={dz} onChange={(event) => setDz(event.target.value)} />
                        </label>
                    </>
                )}

                {(isRing || isDisk) && (
                    <label className="input-row">
                        <span>반지름 r</span>
                        <input value={radius} onChange={(event) => setRadius(event.target.value)} />
                    </label>
                )}
            </>
        );
    };

    return (
        <section className="panel">
            <div className="view-switch">
                <button
                    className={viewMode === "field" ? "view-button active" : "view-button"}
                    onClick={() => onViewModeChange("field")}
                >
                    전기장 벡터
                </button>
                <button
                    className={viewMode === "potential" ? "view-button active" : "view-button"}
                    onClick={() => onViewModeChange("potential")}
                >
                    전위 단면
                </button>
            </div>

            <h2>3D 전자기학 입력</h2>
            <p className="panel-intro">
                점전하, 선전하, 면전하, 고리 전하, 원판 전하를 배치할 수 있습니다.
                전기장 모드에서는 관측점 P에서의 벡터를, 전위 모드에서는 z 단면의 스칼라 분포를 보여줍니다.
            </p>

            <label className="input-row">
                <span>전하 종류</span>
                <select value={chargeType} onChange={(event) => setChargeType(event.target.value)}>
                    <option value="point">점전하</option>
                    <option value="line">선전하</option>
                    <option value="plane">면전하</option>
                    <option value="ring">고리 전하</option>
                    <option value="disk">원판 전하</option>
                </select>
            </label>

            <div className="input-grid compact-grid">
                {renderChargeInputs()}
                <label className="input-row">
                    <span>상수 k</span>
                    <input value={k} onChange={(event) => setK(event.target.value)} />
                </label>
            </div>

            <div className="button-stack">
                <button className="primary-button" onClick={handleAddCharge}>
                    전하 추가
                </button>
                <button className="secondary-button" onClick={loadExample}>
                    전체 예시 불러오기
                </button>
            </div>

            {errorMessage && <p className="error-message">{errorMessage}</p>}

            <div className="section-header">
                <h3>관측점 P</h3>
                <button className="small-button" onClick={applyObservationPoint}>
                    관측점 적용
                </button>
            </div>

            <div className="input-grid observation-grid">
                <label className="input-row">
                    <span>x</span>
                    <input value={obsX} onChange={(event) => setObsX(event.target.value)} />
                </label>
                <label className="input-row">
                    <span>y</span>
                    <input value={obsY} onChange={(event) => setObsY(event.target.value)} />
                </label>
                <label className="input-row">
                    <span>z</span>
                    <input value={obsZ} onChange={(event) => setObsZ(event.target.value)} />
                </label>
            </div>

            <div className="section-header">
                <h3>전위 단면 설정</h3>
                <button className="small-button" onClick={applyPotentialSlice}>
                    단면 적용
                </button>
            </div>

            <div className="input-grid">
                <label className="input-row">
                    <span>단면 z</span>
                    <input value={sliceZInput} onChange={(event) => setSliceZInput(event.target.value)} />
                </label>
            </div>

            <div className="section-header">
                <h3>배치된 전하</h3>
                <button className="small-button" onClick={onClearCharges}>
                    전체 삭제
                </button>
            </div>

            {charges.length === 0 ? (
                <p className="empty-text">아직 배치된 전하가 없습니다.</p>
            ) : (
                <ul className="charge-list">
                    {charges.map((charge, index) => (
                        <li key={`${charge.getName()}-${index}`}>
                            <span>{charge.getName()}</span>
                            <button onClick={() => onRemoveCharge(index)}>
                                삭제
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            <div className="hint-box">
                <p>사용 팁</p>
                <ul>
                    <li>전기장 모드에서는 마우스로 드래그해 장면을 회전할 수 있습니다.</li>
                    <li>전위 모드는 x-y 평면의 z 단면을 색으로 보여줍니다.</li>
                    <li>무한 선전하와 무한 면전하는 절대 전위가 발산하므로 전위 합산에서 제외됩니다.</li>
                </ul>
            </div>
        </section>
    );
}

export default ChargeInputPanel;
