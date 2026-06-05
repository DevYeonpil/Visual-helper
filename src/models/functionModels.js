import { useState } from "react";
import ChargeInputPanel from "./components/ChargeInputPanel";
import ElectricFieldCanvas from "./components/ElectricFieldCanvas";
import { ChargeSystem2D } from "./models/electromagneticsModels";
import "./App.css";

function App(){
    const [chargeSystem, setChargeSystem] = useState(new ChargeSystem2D());

    const refreshChargeSystem = (nextSystem) => {
        setChargeSystem(nextSystem);
    };

    const addCharge = (charge) => {
        const nextSystem = new ChargeSystem2D();

        for(const existingCharge of chargeSystem.getCharges()){
            nextSystem.addCharge(existingCharge);
        }

        nextSystem.addCharge(charge);
        refreshChargeSystem(nextSystem);
    };

    const removeCharge = (index) => {
        const nextSystem = new ChargeSystem2D();

        chargeSystem.getCharges().forEach((charge, chargeIndex) => {
            if(chargeIndex !== index){
                nextSystem.addCharge(charge);
            }
        });

        refreshChargeSystem(nextSystem);
    };

    const clearCharges = () => {
        refreshChargeSystem(new ChargeSystem2D());
    };

    return (
        <main className="app">
            <aside className="sidebar">
                <h1>전자기학 시각화</h1>

                <ChargeInputPanel
                    charges={chargeSystem.getCharges()}
                    onAddCharge={addCharge}
                    onRemoveCharge={removeCharge}
                    onClearCharges={clearCharges}
                />
            </aside>

            <section className="content">
                <ElectricFieldCanvas chargeSystem={chargeSystem} />
            </section>
        </main>
    );
}

export default App;