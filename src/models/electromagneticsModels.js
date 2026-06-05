const TWO_PI = Math.PI * 2;

export class Vector2{
    constructor(x = 0, y = 0){
        this.x = Number(x);
        this.y = Number(y);
    }

    add(other){
        return new Vector2(this.x + other.x, this.y + other.y);
    }

    sub(other){
        return new Vector2(this.x - other.x, this.y - other.y);
    }

    mul(scalar){
        return new Vector2(this.x * scalar, this.y * scalar);
    }

    magnitude(){
        return Math.sqrt(this.x * this.x + this.y * this.y);
    }

    normalized(){
        const magnitude = this.magnitude();

        if(magnitude < 1e-12){
            return new Vector2(0, 0);
        }

        return this.mul(1 / magnitude);
    }
}

export class Vector3{
    constructor(x = 0, y = 0, z = 0){
        this.x = Number(x);
        this.y = Number(y);
        this.z = Number(z);
    }

    add(other){
        return new Vector3(this.x + other.x, this.y + other.y, this.z + other.z);
    }

    sub(other){
        return new Vector3(this.x - other.x, this.y - other.y, this.z - other.z);
    }

    mul(scalar){
        return new Vector3(this.x * scalar, this.y * scalar, this.z * scalar);
    }

    dot(other){
        return this.x * other.x + this.y * other.y + this.z * other.z;
    }

    cross(other){
        return new Vector3(
            this.y * other.z - this.z * other.y,
            this.z * other.x - this.x * other.z,
            this.x * other.y - this.y * other.x
        );
    }

    magnitude(){
        return Math.sqrt(
            this.x * this.x +
            this.y * this.y +
            this.z * this.z
        );
    }

    normalized(){
        const magnitude = this.magnitude();

        if(magnitude < 1e-12){
            return new Vector3(0, 0, 0);
        }

        return this.mul(1 / magnitude);
    }
}

function ensureUnitVector(vector, label){
    const normalized = vector.normalized();

    if(normalized.magnitude() < 1e-12){
        throw new Error(`${label} 벡터는 0일 수 없습니다.`);
    }

    return normalized;
}

function createPlaneBasis(normal){
    let helper = Math.abs(normal.x) > 0.82
        ? new Vector3(0, 1, 0)
        : new Vector3(1, 0, 0);

    let basis1 = normal.cross(helper).normalized();

    if(basis1.magnitude() < 1e-12){
        helper = new Vector3(0, 0, 1);
        basis1 = normal.cross(helper).normalized();
    }

    const basis2 = normal.cross(basis1).normalized();
    return { basis1, basis2 };
}

function accumulateFieldFromPointCharge(point, sourcePosition, chargeAmount, k){
    const rVector = point.sub(sourcePosition);
    const distance = rVector.magnitude();

    if(distance < 1e-8){
        return new Vector3(0, 0, 0);
    }

    return rVector.mul((k * chargeAmount) / Math.pow(distance, 3));
}

function accumulatePotentialFromPointCharge(point, sourcePosition, chargeAmount, k){
    const distance = point.sub(sourcePosition).magnitude();

    if(distance < 1e-8){
        return 0;
    }

    return (k * chargeAmount) / distance;
}

export class BaseCharge2D{
    calculateFieldAt(point){
        void point;
        throw new Error("calculateFieldAt() must be overridden.");
    }

    getName(){
        throw new Error("getName() must be overridden.");
    }
}

export class BaseCharge3D{
    calculateFieldAt(point){
        void point;
        throw new Error("calculateFieldAt() must be overridden.");
    }

    supportsPotential(){
        return false;
    }

    calculatePotentialAt(point){
        void point;
        throw new Error("calculatePotentialAt() is not supported for this charge.");
    }

    getName(){
        throw new Error("getName() must be overridden.");
    }
}

export class PointCharge2D extends BaseCharge2D{
    constructor(q, x, y, k = 1){
        super();
        this.kind = "point2d";
        this.q = Number(q);
        this.position = new Vector2(x, y);
        this.k = Number(k);
    }

    calculateFieldAt(point){
        const rVector = point.sub(this.position);
        const distance = rVector.magnitude();

        if(distance < 0.15){
            return new Vector2(0, 0);
        }

        return rVector.mul(this.k * this.q / Math.pow(distance, 3));
    }

    getName(){
        return `점전하 q=${this.q}, (${this.position.x}, ${this.position.y})`;
    }
}

export class PointCharge3D extends BaseCharge3D{
    constructor(q, x, y, z, k = 1){
        super();
        this.kind = "point";
        this.q = Number(q);
        this.position = new Vector3(x, y, z);
        this.k = Number(k);
    }

    calculateFieldAt(point){
        return accumulateFieldFromPointCharge(point, this.position, this.q, this.k);
    }

    supportsPotential(){
        return true;
    }

    calculatePotentialAt(point){
        return accumulatePotentialFromPointCharge(point, this.position, this.q, this.k);
    }

    getName(){
        return `점전하 q=${this.q}, pos=(${this.position.x.toFixed(2)}, ${this.position.y.toFixed(2)}, ${this.position.z.toFixed(2)})`;
    }
}

export class LineCharge3D extends BaseCharge3D{
    constructor(linearDensity, x, y, z, dx, dy, dz, k = 1){
        super();
        this.kind = "line";
        this.linearDensity = Number(linearDensity);
        this.position = new Vector3(x, y, z);
        this.direction = ensureUnitVector(new Vector3(dx, dy, dz), "선전하 방향");
        this.k = Number(k);
    }

    calculateFieldAt(point){
        const relative = point.sub(this.position);
        const parallelAmount = relative.dot(this.direction);
        const parallel = this.direction.mul(parallelAmount);
        const perpendicular = relative.sub(parallel);
        const rho = perpendicular.magnitude();

        if(rho < 1e-8){
            return new Vector3(0, 0, 0);
        }

        const magnitude = (2 * this.k * this.linearDensity) / rho;
        return perpendicular.normalized().mul(magnitude);
    }

    getName(){
        return `선전하 λ=${this.linearDensity}, point=(${this.position.x.toFixed(2)}, ${this.position.y.toFixed(2)}, ${this.position.z.toFixed(2)}), dir=(${this.direction.x.toFixed(2)}, ${this.direction.y.toFixed(2)}, ${this.direction.z.toFixed(2)})`;
    }
}

export class PlaneCharge3D extends BaseCharge3D{
    constructor(surfaceDensity, x, y, z, nx, ny, nz, k = 1){
        super();
        this.kind = "plane";
        this.surfaceDensity = Number(surfaceDensity);
        this.position = new Vector3(x, y, z);
        this.normal = ensureUnitVector(new Vector3(nx, ny, nz), "면전하 법선");
        this.k = Number(k);
    }

    calculateFieldAt(point){
        const signedDistance = point.sub(this.position).dot(this.normal);

        if(Math.abs(signedDistance) < 1e-8){
            return new Vector3(0, 0, 0);
        }

        const direction = signedDistance > 0 ? this.normal : this.normal.mul(-1);
        const magnitude = 2 * Math.PI * this.k * this.surfaceDensity;
        return direction.mul(magnitude);
    }

    getName(){
        return `면전하 σ=${this.surfaceDensity}, point=(${this.position.x.toFixed(2)}, ${this.position.y.toFixed(2)}, ${this.position.z.toFixed(2)}), normal=(${this.normal.x.toFixed(2)}, ${this.normal.y.toFixed(2)}, ${this.normal.z.toFixed(2)})`;
    }
}

export class RingCharge3D extends BaseCharge3D{
    constructor(totalCharge, x, y, z, nx, ny, nz, radius, k = 1, segments = 60){
        super();
        this.kind = "ring";
        this.totalCharge = Number(totalCharge);
        this.position = new Vector3(x, y, z);
        this.normal = ensureUnitVector(new Vector3(nx, ny, nz), "고리 전하 법선");
        this.radius = Number(radius);
        this.k = Number(k);
        this.segments = Math.max(24, Math.round(segments));

        if(this.radius <= 0){
            throw new Error("고리 전하의 반지름은 0보다 커야 합니다.");
        }
    }

    getSamplePoints(){
        const { basis1, basis2 } = createPlaneBasis(this.normal);
        const elementCharge = this.totalCharge / this.segments;

        return Array.from({ length: this.segments }, (_, index) => {
            const theta = (TWO_PI * index) / this.segments;
            const offset = basis1.mul(Math.cos(theta) * this.radius).add(
                basis2.mul(Math.sin(theta) * this.radius)
            );

            return {
                position: this.position.add(offset),
                charge: elementCharge
            };
        });
    }

    calculateFieldAt(point){
        return this.getSamplePoints().reduce((total, sample) => {
            return total.add(
                accumulateFieldFromPointCharge(point, sample.position, sample.charge, this.k)
            );
        }, new Vector3(0, 0, 0));
    }

    supportsPotential(){
        return true;
    }

    calculatePotentialAt(point){
        return this.getSamplePoints().reduce((total, sample) => {
            return total + accumulatePotentialFromPointCharge(point, sample.position, sample.charge, this.k);
        }, 0);
    }

    getName(){
        return `고리 전하 Q=${this.totalCharge}, center=(${this.position.x.toFixed(2)}, ${this.position.y.toFixed(2)}, ${this.position.z.toFixed(2)}), r=${this.radius.toFixed(2)}`;
    }
}

export class DiskCharge3D extends BaseCharge3D{
    constructor(surfaceDensity, x, y, z, nx, ny, nz, radius, k = 1, radialSegments = 7, angularSegments = 18){
        super();
        this.kind = "disk";
        this.surfaceDensity = Number(surfaceDensity);
        this.position = new Vector3(x, y, z);
        this.normal = ensureUnitVector(new Vector3(nx, ny, nz), "원판 전하 법선");
        this.radius = Number(radius);
        this.k = Number(k);
        this.radialSegments = Math.max(4, Math.round(radialSegments));
        this.angularSegments = Math.max(12, Math.round(angularSegments));

        if(this.radius <= 0){
            throw new Error("원판 전하의 반지름은 0보다 커야 합니다.");
        }
    }

    getSampleElements(){
        const { basis1, basis2 } = createPlaneBasis(this.normal);
        const radialStep = this.radius / this.radialSegments;
        const samples = [];

        for(let radialIndex = 0; radialIndex < this.radialSegments; radialIndex += 1){
            const radiusMid = (radialIndex + 0.5) * radialStep;
            const thetaCount = Math.max(
                12,
                Math.round(this.angularSegments * ((radialIndex + 1) / this.radialSegments))
            );
            const thetaStep = TWO_PI / thetaCount;
            const areaElement = radiusMid * radialStep * thetaStep;
            const sampleCharge = this.surfaceDensity * areaElement;

            for(let thetaIndex = 0; thetaIndex < thetaCount; thetaIndex += 1){
                const theta = thetaIndex * thetaStep;
                const offset = basis1.mul(Math.cos(theta) * radiusMid).add(
                    basis2.mul(Math.sin(theta) * radiusMid)
                );

                samples.push({
                    position: this.position.add(offset),
                    charge: sampleCharge
                });
            }
        }

        return samples;
    }

    calculateFieldAt(point){
        return this.getSampleElements().reduce((total, sample) => {
            return total.add(
                accumulateFieldFromPointCharge(point, sample.position, sample.charge, this.k)
            );
        }, new Vector3(0, 0, 0));
    }

    supportsPotential(){
        return true;
    }

    calculatePotentialAt(point){
        return this.getSampleElements().reduce((total, sample) => {
            return total + accumulatePotentialFromPointCharge(point, sample.position, sample.charge, this.k);
        }, 0);
    }

    getName(){
        return `원판 전하 σ=${this.surfaceDensity}, center=(${this.position.x.toFixed(2)}, ${this.position.y.toFixed(2)}, ${this.position.z.toFixed(2)}), r=${this.radius.toFixed(2)}`;
    }
}

export class ChargeSystem2D{
    constructor(){
        this.charges = [];
    }

    addCharge(charge){
        this.charges.push(charge);
    }

    removeCharge(index){
        if(index >= 0 && index < this.charges.length){
            this.charges.splice(index, 1);
        }
    }

    clear(){
        this.charges = [];
    }

    getCharges(){
        return this.charges;
    }

    calculateTotalFieldAt(point){
        let total = new Vector2(0, 0);

        for(const charge of this.charges){
            total = total.add(charge.calculateFieldAt(point));
        }

        return total;
    }
}

export class ChargeSystem3D{
    constructor(){
        this.charges = [];
    }

    addCharge(charge){
        this.charges.push(charge);
    }

    removeCharge(index){
        if(index >= 0 && index < this.charges.length){
            this.charges.splice(index, 1);
        }
    }

    clear(){
        this.charges = [];
    }

    getCharges(){
        return this.charges;
    }

    calculateIndividualFields(point){
        return this.charges.map((charge) => [charge, charge.calculateFieldAt(point)]);
    }

    calculateTotalFieldAt(point){
        let total = new Vector3(0, 0, 0);

        for(const charge of this.charges){
            total = total.add(charge.calculateFieldAt(point));
        }

        return total;
    }

    calculatePotentialContributions(point){
        return this.charges.map((charge) => {
            if(!charge.supportsPotential()){
                return {
                    charge,
                    supported: false,
                    potential: 0
                };
            }

            return {
                charge,
                supported: true,
                potential: charge.calculatePotentialAt(point)
            };
        });
    }

    calculateTotalPotentialAt(point){
        return this.calculatePotentialContributions(point).reduce((total, entry) => {
            return entry.supported ? total + entry.potential : total;
        }, 0);
    }
}
