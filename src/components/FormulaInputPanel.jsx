import { useState } from "react";
import { parseLinearEquation } from "../models/functionModels";

function FormulaInputPanel({ onAddFunction }){
    const [equationInput, setEquationInput] = useState("y = 2x + 5");
    const [errorMessage, setErrorMessage] = useState("");

    const handleAddFunction = () => {
        try{
            const functionObj = parseLinearEquation(equationInput);
            onAddFunction(functionObj);
            setErrorMessage("");
        }
        catch(error){
            setErrorMessage(error.message);
        }
    };

    return (
        <section className="panel">
            <h2>수식 입력</h2>

            <label className="input-row">
                <span>일차함수</span>
                <input
                    value={equationInput}
                    onChange={(event) => setEquationInput(event.target.value)}
                    placeholder="예: y = 2x + 5"
                />
            </label>

            <button className="primary-button" onClick={handleAddFunction}>
                그래프 추가
            </button>

            <div className="hint-box">
                <p>입력 예시</p>
                <ul>
                    <li>y = 2x + 5</li>
                    <li>y = -3x - 1</li>
                    <li>y = x + 2</li>
                    <li>y = -x + 4</li>
                    <li>y = 5</li>
                </ul>
            </div>

            {errorMessage && (
                <p className="error-message">{errorMessage}</p>
            )}
        </section>
    );
}

export default FormulaInputPanel;