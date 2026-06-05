import { useState } from "react";
import ChargeInputPanel from "./components/ChargeInputPanel";
import DifferentialEquationCanvas from "./components/DifferentialEquationCanvas";
import DifferentialEquationPanel from "./components/DifferentialEquationPanel";
import ElectricFieldCanvas from "./components/ElectricFieldCanvas";
import PotentialCanvas from "./components/PotentialCanvas";
import { ChargeSystem3D } from "./models/electromagneticsModels";
import "./App.css";

function App(){
    const [mode, setMode] = useState("electromagnetics");
    const [electromagneticsView, setElectromagneticsView] = useState("field");
    const [chargeSystem, setChargeSystem] = useState(new ChargeSystem3D());
    const [observationPoint, setObservationPoint] = useState({
        x: 1,
        y: 1.5,
        z: 0.5
    });
    const [potentialSliceZ, setPotentialSliceZ] = useState(0);
    const [differentialConfig, setDifferentialConfig] = useState({
        equationInput: "y' = 0.6y",
        c1: 1.2,
        c2: 0,
        xMin: -8,
        xMax: 8
    });

    const addCharge = (charge) => {
        setChargeSystem((previousSystem) => {
            const nextSystem = new ChargeSystem3D();

            for(const existingCharge of previousSystem.getCharges()){
                nextSystem.addCharge(existingCharge);
            }

            nextSystem.addCharge(charge);
            return nextSystem;
        });
    };

    const removeCharge = (index) => {
        setChargeSystem((previousSystem) => {
            const nextSystem = new ChargeSystem3D();

            previousSystem.getCharges().forEach((charge, chargeIndex) => {
                if(chargeIndex !== index){
                    nextSystem.addCharge(charge);
                }
            });

            return nextSystem;
        });
    };

    const clearCharges = () => {
        setChargeSystem(new ChargeSystem3D());
    };

    const isElectromagnetics = mode === "electromagnetics";

    return (
        <main className="app">
            <aside className="sidebar">
                <div className="mode-switch">
                    <button
                        className={isElectromagnetics ? "mode-button active" : "mode-button"}
                        onClick={() => setMode("electromagnetics")}
                    >
                        3D 전자기학
                    </button>
                    <button
                        className={!isElectromagnetics ? "mode-button active" : "mode-button"}
                        onClick={() => setMode("differential")}
                    >
                        미분방정식
                    </button>
                </div>

                <h1>{isElectromagnetics ? "3D 전자기학 시각화" : "미분방정식 시각화"}</h1>
                <p className="sidebar-intro">
                    {isElectromagnetics
                        ? "점전하, 선전하, 면전하, 고리 전하, 원판 전하를 배치하고 전기장 벡터와 전위 단면을 함께 살펴볼 수 있습니다."
                        : "미분방정식을 직접 입력하면 식을 해석해 그래프와 일반해를 함께 보여줍니다. 1계 미분방정식과 상수계수 2계 동차 미분방정식을 지원합니다."}
                </p>

                {isElectromagnetics ? (
                    <ChargeInputPanel
                        charges={chargeSystem.getCharges()}
                        observationPoint={observationPoint}
                        potentialSliceZ={potentialSliceZ}
                        viewMode={electromagneticsView}
                        onObservationPointChange={setObservationPoint}
                        onPotentialSliceZChange={setPotentialSliceZ}
                        onViewModeChange={setElectromagneticsView}
                        onAddCharge={addCharge}
                        onRemoveCharge={removeCharge}
                        onClearCharges={clearCharges}
                    />
                ) : (
                    <DifferentialEquationPanel
                        config={differentialConfig}
                        onConfigChange={setDifferentialConfig}
                    />
                )}
            </aside>

            <section className="content">
                {isElectromagnetics ? (
                    electromagneticsView === "field" ? (
                        <ElectricFieldCanvas
                            chargeSystem={chargeSystem}
                            observationPoint={observationPoint}
                        />
                    ) : (
                        <PotentialCanvas
                            chargeSystem={chargeSystem}
                            sliceZ={potentialSliceZ}
                        />
                    )
                ) : (
                    <DifferentialEquationCanvas
                        config={differentialConfig}
                    />
                )}
            </section>
        </main>
    );
}

export default App;
