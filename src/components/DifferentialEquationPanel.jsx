function DifferentialEquationPanel({ config, onConfigChange }){
    const updateConfig = (patch) => {
        onConfigChange({
            ...config,
            ...patch
        });
    };

    const loadExample = (equationInput, c1, c2, xMin, xMax) => {
        updateConfig({
            equationInput,
            c1,
            c2,
            xMin,
            xMax
        });
    };

    return (
        <section className="panel">
            <h2>미분방정식 시각화</h2>
            <p className="panel-intro">
                미분방정식을 식 형태로 직접 입력하면 자동으로 해석합니다.
                현재 `y&apos; = ky`, `y&apos; = ax`, `y&apos; + ay = b`,
                `y&apos;&apos; + ay&apos; + by = 0` 형태를 지원합니다.
            </p>

            <label className="input-row">
                <span>방정식 입력</span>
                <input
                    value={config.equationInput}
                    onChange={(event) => updateConfig({ equationInput: event.target.value })}
                    placeholder="예) y'' + 3y' + 2y = 0"
                />
            </label>

            <div className="input-grid compact-grid">
                <label className="input-row">
                    <span>적분상수 C1</span>
                    <input
                        type="number"
                        step="0.1"
                        value={config.c1}
                        onChange={(event) => updateConfig({ c1: Number(event.target.value) })}
                    />
                </label>

                <label className="input-row">
                    <span>적분상수 C2</span>
                    <input
                        type="number"
                        step="0.1"
                        value={config.c2}
                        onChange={(event) => updateConfig({ c2: Number(event.target.value) })}
                    />
                </label>

                <label className="input-row">
                    <span>x 최소값</span>
                    <input
                        type="number"
                        step="1"
                        value={config.xMin}
                        onChange={(event) => updateConfig({ xMin: Number(event.target.value) })}
                    />
                </label>

                <label className="input-row">
                    <span>x 최대값</span>
                    <input
                        type="number"
                        step="1"
                        value={config.xMax}
                        onChange={(event) => updateConfig({ xMax: Number(event.target.value) })}
                    />
                </label>
            </div>

            <div className="slider-block">
                <div className="slider-header">
                    <span>C1 슬라이더</span>
                    <strong>{config.c1.toFixed(2)}</strong>
                </div>
                <input
                    className="range-slider"
                    type="range"
                    min="-10"
                    max="10"
                    step="0.1"
                    value={config.c1}
                    onChange={(event) => updateConfig({ c1: Number(event.target.value) })}
                />
            </div>

            <div className="slider-block">
                <div className="slider-header">
                    <span>C2 슬라이더</span>
                    <strong>{config.c2.toFixed(2)}</strong>
                </div>
                <input
                    className="range-slider"
                    type="range"
                    min="-10"
                    max="10"
                    step="0.1"
                    value={config.c2}
                    onChange={(event) => updateConfig({ c2: Number(event.target.value) })}
                />
            </div>

            <div className="button-stack">
                <button
                    className="primary-button"
                    onClick={() => loadExample("y' = 0.6y", 1.2, 0, -8, 8)}
                >
                    예시: y&apos; = ky
                </button>
                <button
                    className="secondary-button"
                    onClick={() => loadExample("y' = 0.9x", -1.5, 0, -10, 10)}
                >
                    예시: y&apos; = ax
                </button>
                <button
                    className="secondary-button"
                    onClick={() => loadExample("y' + 1.4y = 2.4", 1.8, 0, -6, 8)}
                >
                    예시: y&apos; + ay = b
                </button>
                <button
                    className="secondary-button"
                    onClick={() => loadExample("y'' + 3y' + 2y = 0", 1.4, -0.6, -4, 6)}
                >
                    예시: 2계 미분방정식
                </button>
            </div>

            <div className="hint-box">
                <p>입력 예시</p>
                <ul>
                    <li>`y' = 2y`</li>
                    <li>`y' = -3x`</li>
                    <li>`y' + 2y = 5`</li>
                    <li>`y'' + 3y' + 2y = 0`</li>
                    <li>`y'' - 4y = 0`</li>
                </ul>
            </div>
        </section>
    );
}

export default DifferentialEquationPanel;
