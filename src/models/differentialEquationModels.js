class BaseDifferentialSolution2D{
    constructor(c1 = 1, c2 = 0){
        this.c1 = Number(c1);
        this.c2 = Number(c2);
    }

    calculateY(x){
        void x;
        throw new Error("calculateY() must be overridden.");
    }

    getEquation(){
        throw new Error("getEquation() must be overridden.");
    }

    getGeneralSolutionText(){
        throw new Error("getGeneralSolutionText() must be overridden.");
    }

    usesSecondConstant(){
        return false;
    }
}

export class ExponentialGrowthDecaySolution extends BaseDifferentialSolution2D{
    constructor(k, c1 = 1){
        super(c1, 0);
        this.k = Number(k);
    }

    calculateY(x){
        return this.c1 * Math.exp(this.k * x);
    }

    getEquation(){
        return `y = ${this.c1.toFixed(2)} e^(${this.k}x)`;
    }

    getGeneralSolutionText(){
        return `일반해: y = C e^(${this.k}x)`;
    }
}

export class PolynomialIntegralSolution extends BaseDifferentialSolution2D{
    constructor(a, c1 = 0){
        super(c1, 0);
        this.a = Number(a);
    }

    calculateY(x){
        return (this.a / 2) * x * x + this.c1;
    }

    getEquation(){
        return `y = (${this.a}/2) x^2 + ${this.c1.toFixed(2)}`;
    }

    getGeneralSolutionText(){
        return `일반해: y = (${this.a}/2) x^2 + C`;
    }
}

export class FirstOrderLinearSolution extends BaseDifferentialSolution2D{
    constructor(a, b, c1 = 1){
        if(Math.abs(Number(a)) < 1e-12){
            throw new Error("y' + ay = b 형태에서는 계수 a가 0일 수 없습니다.");
        }

        super(c1, 0);
        this.a = Number(a);
        this.b = Number(b);
    }

    calculateY(x){
        return this.c1 * Math.exp(-this.a * x) + this.b / this.a;
    }

    getEquation(){
        return `y = ${this.c1.toFixed(2)} e^(-${this.a}x) + ${(this.b / this.a).toFixed(2)}`;
    }

    getGeneralSolutionText(){
        return `일반해: y = C e^(-${this.a}x) + ${this.b}/${this.a}`;
    }
}

export class SecondOrderConstantSolution extends BaseDifferentialSolution2D{
    constructor(a, b, c1 = 1, c2 = 0){
        super(c1, c2);
        this.a = Number(a);
        this.b = Number(b);
        this.discriminant = this.a * this.a - 4 * this.b;
    }

    usesSecondConstant(){
        return true;
    }

    calculateY(x){
        if(this.discriminant > 1e-12){
            const sqrtDisc = Math.sqrt(this.discriminant);
            const r1 = (-this.a + sqrtDisc) / 2;
            const r2 = (-this.a - sqrtDisc) / 2;
            return this.c1 * Math.exp(r1 * x) + this.c2 * Math.exp(r2 * x);
        }

        if(Math.abs(this.discriminant) <= 1e-12){
            const r = -this.a / 2;
            return (this.c1 + this.c2 * x) * Math.exp(r * x);
        }

        const alpha = -this.a / 2;
        const beta = Math.sqrt(-this.discriminant) / 2;
        return Math.exp(alpha * x) * (
            this.c1 * Math.cos(beta * x) +
            this.c2 * Math.sin(beta * x)
        );
    }

    getEquation(){
        if(this.discriminant > 1e-12){
            const sqrtDisc = Math.sqrt(this.discriminant);
            const r1 = (-this.a + sqrtDisc) / 2;
            const r2 = (-this.a - sqrtDisc) / 2;
            return `y = ${this.c1.toFixed(2)} e^(${r1.toFixed(2)}x) + ${this.c2.toFixed(2)} e^(${r2.toFixed(2)}x)`;
        }

        if(Math.abs(this.discriminant) <= 1e-12){
            const r = -this.a / 2;
            return `y = (${this.c1.toFixed(2)} + ${this.c2.toFixed(2)}x) e^(${r.toFixed(2)}x)`;
        }

        const alpha = -this.a / 2;
        const beta = Math.sqrt(-this.discriminant) / 2;
        return `y = e^(${alpha.toFixed(2)}x) [${this.c1.toFixed(2)} cos(${beta.toFixed(2)}x) + ${this.c2.toFixed(2)} sin(${beta.toFixed(2)}x)]`;
    }

    getGeneralSolutionText(){
        return `일반해: 특성방정식 r^2 + ${this.a}r + ${this.b} = 0 을 이용해 구한 해`;
    }
}

function normalizeEquationInput(equationInput){
    return equationInput
        .toLowerCase()
        .replace(/\s+/g, "")
        .replace(/′/g, "'")
        .replace(/−/g, "-")
        .replace(/–/g, "-");
}

function parseSignedNumber(value, fallback = 1){
    if(value === "" || value === "+"){
        return fallback;
    }

    if(value === "-"){
        return -fallback;
    }

    const result = Number(value);

    if(Number.isNaN(result)){
        throw new Error(`계수를 해석할 수 없습니다: ${value}`);
    }

    return result;
}

function parseSecondOrderRemainder(remainder){
    if(remainder === ""){
        return { a: 0, b: 0 };
    }

    const signedRemainder = remainder[0] === "+" || remainder[0] === "-"
        ? remainder
        : `+${remainder}`;
    const terms = signedRemainder.match(/[+-][^+-]+/g) ?? [];

    let a = 0;
    let b = 0;

    for(const term of terms){
        if(term.endsWith("y'")){
            a += parseSignedNumber(term.slice(0, -2), 1);
            continue;
        }

        if(term.endsWith("y")){
            b += parseSignedNumber(term.slice(0, -1), 1);
            continue;
        }

        throw new Error("지원하는 2계 형태는 y'' + ay' + by = 0 입니다.");
    }

    return { a, b };
}

export function parseDifferentialEquation(equationInput){
    const normalized = normalizeEquationInput(equationInput);

    const growthMatch = normalized.match(/^y'=([+-]?(?:\d+(?:\.\d+)?|\.\d+)?|\+|-)?y$/);
    if(growthMatch){
        return {
            type: "growth",
            k: parseSignedNumber(growthMatch[1] ?? "", 1)
        };
    }

    const integralMatch = normalized.match(/^y'=([+-]?(?:\d+(?:\.\d+)?|\.\d+)?|\+|-)?x$/);
    if(integralMatch){
        return {
            type: "integral",
            a: parseSignedNumber(integralMatch[1] ?? "", 1)
        };
    }

    const linearMatch = normalized.match(/^y'([+-](?:\d+(?:\.\d+)?|\.\d+)?|\+|-)y=([+-]?(?:\d+(?:\.\d+)?|\.\d+)?)$/);
    if(linearMatch){
        return {
            type: "linear",
            a: parseSignedNumber(linearMatch[1], 1),
            b: Number(linearMatch[2])
        };
    }

    const secondOrderMatch = normalized.match(/^y''(.*)=0$/);
    if(secondOrderMatch){
        return {
            type: "second-order",
            ...parseSecondOrderRemainder(secondOrderMatch[1])
        };
    }

    throw new Error(
        "지원 형식: y' = ky, y' = ax, y' + ay = b, y'' + ay' + by = 0"
    );
}

export function createDifferentialSolution(config){
    const parsed = parseDifferentialEquation(config.equationInput);

    if(parsed.type === "growth"){
        return new ExponentialGrowthDecaySolution(parsed.k, config.c1);
    }

    if(parsed.type === "integral"){
        return new PolynomialIntegralSolution(parsed.a, config.c1);
    }

    if(parsed.type === "linear"){
        return new FirstOrderLinearSolution(parsed.a, parsed.b, config.c1);
    }

    if(parsed.type === "second-order"){
        return new SecondOrderConstantSolution(parsed.a, parsed.b, config.c1, config.c2);
    }

    throw new Error("지원하지 않는 방정식 형식입니다.");
}
