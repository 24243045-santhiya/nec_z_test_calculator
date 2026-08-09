from flask import Flask, render_template, request, jsonify
from scipy import stats
import numpy as np

app = Flask(__name__)


@app.route('/')
def home():
    return render_template('home.html')


@app.route('/analyze')
def analyze():
    return render_template('analyze.html')


@app.route('/learn')
def learn():
    return render_template('learn.html')


@app.route('/ztable')
def ztable():
    return render_template('ztable.html')


def validate_positive(value, field_name):
    if value <= 0:
        raise ValueError(f"{field_name} must be greater than 0.")


def validate_alpha(alpha):
    if not (0 < alpha < 1):
        raise ValueError("Alpha must be between 0 and 1.")


@app.route('/calculate', methods=['POST'])
def calculate():
    try:
        data = request.get_json()

        if not data:
            return jsonify({
                "success": False,
                "error": "No input data received."
            }), 400

        test_type = data.get('test_type')
        tail = data.get('tail')
        alpha = float(data.get('alpha', 0.05))

        validate_alpha(alpha)

        if tail not in ['left', 'right', 'two']:
            return jsonify({
                "success": False,
                "error": "Invalid tail type selected."
            }), 400

        result = {}

        if test_type == 'one_sample':
            x_bar = float(data.get('x_bar', 0))
            mu = float(data.get('mu', 0))
            sigma = float(data.get('sigma', 0))
            n = int(data.get('n', 0))

            validate_positive(sigma, "Population standard deviation")
            validate_positive(n, "Sample size")

            se = sigma / np.sqrt(n)
            z = (x_bar - mu) / se

            result['se'] = float(round(se, 4))
            result['z'] = float(round(z, 4))
            result['formula'] = f"Z = ({x_bar} - {mu}) / ({sigma} / √{n})"
            result['steps'] = [
                "Step 1 – Formula: Z = (x̄ − μ) / (σ / √n)",
                f"Step 2 – Given values: x̄ = {x_bar}, μ = {mu}, σ = {sigma}, n = {n}",
                f"Step 3 – Standard Error: SE = {sigma} / √{n} = {round(se, 4)}",
                f"Step 4 – Z value: Z = ({x_bar} − {mu}) / {round(se, 4)} = {round(z, 4)}"
            ]

        elif test_type == 'two_sample':
            x1 = float(data.get('x1', 0))
            x2 = float(data.get('x2', 0))
            s1 = float(data.get('s1', 0))
            s2 = float(data.get('s2', 0))
            n1 = int(data.get('n1', 0))
            n2 = int(data.get('n2', 0))

            validate_positive(s1, "Sample 1 standard deviation")
            validate_positive(s2, "Sample 2 standard deviation")
            validate_positive(n1, "Sample 1 size")
            validate_positive(n2, "Sample 2 size")

            se = np.sqrt((s1 ** 2 / n1) + (s2 ** 2 / n2))
            z = (x1 - x2) / se

            result['se'] = float(round(se, 4))
            result['z'] = float(round(z, 4))
            result['formula'] = f"Z = ({x1} - {x2}) / √(({s1}²/{n1}) + ({s2}²/{n2}))"
            result['steps'] = [
                "Step 1 – Formula: Z = (x̄₁ − x̄₂) / √((σ₁²/n₁) + (σ₂²/n₂))",
                f"Step 2 – Given values: x̄₁ = {x1}, x̄₂ = {x2}, σ₁ = {s1}, σ₂ = {s2}, n₁ = {n1}, n₂ = {n2}",
                f"Step 3 – Standard Error: SE = √(({s1}²/{n1}) + ({s2}²/{n2})) = {round(se, 4)}",
                f"Step 4 – Z value: Z = ({x1} − {x2}) / {round(se, 4)} = {round(z, 4)}"
            ]

        else:
            return jsonify({
                "success": False,
                "error": "Invalid test type selected."
            }), 400

        z_val = float(result['z'])

        if tail == 'two':
            crit = float(round(stats.norm.ppf(1 - alpha / 2), 4))
            p_val = float(round(2 * (1 - stats.norm.cdf(abs(z_val))), 6))
            reject = bool(abs(z_val) > crit)
            result['critical'] = [float(-crit), float(crit)]
            result['steps'].append(f"Step 5 – Two-tailed critical values: {-crit} and {crit}")
            result['steps'].append(f"Step 6 – P-value = 2 × (1 - Φ(|{round(z_val, 4)}|)) = {p_val}")

        elif tail == 'left':
            crit = float(round(stats.norm.ppf(alpha), 4))
            p_val = float(round(stats.norm.cdf(z_val), 6))
            reject = bool(z_val < crit)
            result['critical'] = [float(crit)]
            result['steps'].append(f"Step 5 – Left-tailed critical value: {crit}")
            result['steps'].append(f"Step 6 – P-value = Φ({round(z_val, 4)}) = {p_val}")

        else:
            crit = float(round(stats.norm.ppf(1 - alpha), 4))
            p_val = float(round(1 - stats.norm.cdf(z_val), 6))
            reject = bool(z_val > crit)
            result['critical'] = [float(crit)]
            result['steps'].append(f"Step 5 – Right-tailed critical value: {crit}")
            result['steps'].append(f"Step 6 – P-value = 1 - Φ({round(z_val, 4)}) = {p_val}")

        result['p_value'] = float(p_val)
        result['reject'] = bool(reject)
        result['decision'] = "Reject H₀" if reject else "Fail to Reject H₀"

        if tail == 'two':
            result['interpretation'] = (
                f"Since |Z| = {round(abs(z_val), 4)} "
                f"{'>' if reject else '<='} {crit}, "
                f"we {'reject' if reject else 'fail to reject'} the null hypothesis "
                f"at alpha = {alpha}."
            )
        else:
            result['interpretation'] = (
                f"Since Z = {round(z_val, 4)} "
                f"{'falls in' if reject else 'does not fall in'} the rejection region, "
                f"we {'reject' if reject else 'fail to reject'} the null hypothesis "
                f"at alpha = {alpha}."
            )

        result['steps'].append(f"Step 7 – Decision: {result['decision']}")
        result['success'] = True

        return jsonify(result)

    except ValueError as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 400

    except Exception as e:
        return jsonify({
            "success": False,
            "error": f"Server error: {str(e)}"
        }), 500


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
    