// We wrap the entire script in a 'DOMContentLoaded' event listener.
// This ensures that the script only runs after the entire HTML
// document has been loaded and parsed, so we can safely find elements by ID.

document.addEventListener('DOMContentLoaded', () => {

    // --- CORE MATH FUNCTIONS ---
    
    function add(a, b) {
        return a + b;
    }

    function subtract(a, b) {
        return a - b;
    }

    function multiply(a, b) {
        return a * b;
    }

    function divide(a, b) {
        if (b === 0) {
            return 'ERROR'; // Handle division by zero
        }
        return a / b;
    }

    /**
     * Performs the calculation.
     * @param {string} operator - The operator (+, -, *, /).
     * @param {number} a - The first operand.
     * @param {number} b - The second operand.
     * @returns {number|string} - The result or 'ERROR'.
     */
    function operate(operator, a, b) {
        switch (operator) {
            case '+':
                return add(a, b);
            case '-':
                return subtract(a, b);
            case '*':
                return multiply(a, b);
            case '/':
                return divide(a, b);
            default:
                return null;
        }
    }

    // --- CALCULATOR STATE ---
    
    // This object holds the entire "memory" of the calculator.
    const calculatorState = {
        displayValue: '0',        // The string value shown on the display.
        firstOperand: null,       // The first number in an operation.
        waitingForSecondOperand: false, // True if we've entered firstOperand and an operator.
        currentOperator: null,    // The operator (+, -, *, /) that was pressed.
        justCalculated: false     // True if the last action was pressing '='.
    };

    // --- DOM ELEMENTS ---
    const display = document.getElementById('display');
    const displayContainer = document.getElementById('display-container');
    const buttons = document.querySelector('.grid');

    // --- HELPER FUNCTIONS ---

    /**
     * Updates the display with the current displayValue and scales text if needed.
     */
    function updateDisplay() {
        display.textContent = calculatorState.displayValue;
        
        // Auto-scale font size to prevent overflow
        const baseFontSize = 56; // 3.5rem or 56px
        const minFontSize = 24; // 1.5rem or 24px
        // 40px padding (p-5 * 2)
        const displayWidth = displayContainer.clientWidth - 40; 
        const textWidth = display.scrollWidth;

        if (textWidth > displayWidth) {
            const newFontSize = Math.max(minFontSize, (displayWidth / textWidth) * baseFontSize);
            display.style.fontSize = `${newFontSize}px`;
        } else {
            display.style.fontSize = `${baseFontSize}px`;
        }
    }
    
    /**
     * Formats a number for display. Rounds long decimals.
     * @param {number} number - The number to format.
     * @returns {string} - The formatted string.
     */
    function formatResult(number) {
        // Use parseFloat and toPrecision to handle floating point inaccuracies
        // and round to a reasonable number of significant digits.
        const rounded = parseFloat(number.toPrecision(12));
        return String(rounded);
    }

    // --- EVENT HANDLERS ---

    /**
     * Handles digit button presses.
     * @param {string} digit - The digit ('0'...'9') that was pressed.
     */
    function inputDigit(digit) {
        const { displayValue, waitingForSecondOperand, justCalculated } = calculatorState;

        // If we just hit '=', pressing a new number should start a new calculation.
        if (justCalculated) {
            calculatorState.displayValue = digit;
            calculatorState.justCalculated = false;
            calculatorState.firstOperand = null; // Clear first operand for new calculation
            calculatorState.currentOperator = null;
            calculatorState.waitingForSecondOperand = false;
            return;
        }

        // If we are waiting for the second number, this new digit starts it.
        if (waitingForSecondOperand) {
            calculatorState.displayValue = digit;
            calculatorState.waitingForSecondOperand = false;
        } else {
            // Otherwise, append the digit (or replace '0').
            calculatorState.displayValue = displayValue === '0' ? digit : displayValue + digit;
        }
    }

    /**
     * Handles the decimal point button.
     */
    function inputDecimal() {
        const { displayValue, justCalculated, waitingForSecondOperand } = calculatorState;
        
        // If we just hit '=', start a new number.
        if (justCalculated) {
            calculatorState.displayValue = '0.';
            calculatorState.justCalculated = false;
            calculatorState.firstOperand = null;
            calculatorState.currentOperator = null;
            calculatorState.waitingForSecondOperand = false;
            return;
        }
        
        // If we are waiting for the second number, start it with "0."
        if (waitingForSecondOperand) {
             calculatorState.displayValue = '0.';
             calculatorState.waitingForSecondOperand = false;
             return;
        }

        // Only add a decimal if one doesn't already exist.
        if (!displayValue.includes('.')) {
            calculatorState.displayValue += '.';
        }
    }
    
    /**
     * Handles operator button presses (+, -, *, /).
     * @param {string} nextOperator - The operator that was pressed.
     */
    function handleOperator(nextOperator) {
        const { firstOperand, displayValue, currentOperator, waitingForSecondOperand } = calculatorState;
        const inputValue = parseFloat(displayValue);

        // This handles the "12 + 7 -" case (chaining operations).
        // If an operator is pressed and we're *not* waiting for a 2nd operand,
        // it means we have a full "a + b" expression ready to be calculated.
        if (currentOperator && !waitingForSecondOperand) {
            const result = operate(currentOperator, firstOperand, inputValue);
            
            if (result === 'ERROR') {
                calculatorState.displayValue = 'ERROR';
                updateDisplay();
                // Don't reset fully, allow 'AC' to be the only way out
                calculatorState.waitingForSecondOperand = true;
                calculatorState.justCalculated = true; // Prevents further ops
                return;
            }
            
            const formattedResult = formatResult(result);
            calculatorState.displayValue = formattedResult;
            calculatorState.firstOperand = parseFloat(formattedResult); // The result becomes the new firstOperand
        } 
        // This is the first time an operator is pressed, or after an '='.
        else if (firstOperand === null) {
            calculatorState.firstOperand = inputValue;
        }

        // Store the new operator and set the flag.
        calculatorState.waitingForSecondOperand = true;
        calculatorState.currentOperator = nextOperator;
        calculatorState.justCalculated = false; // Reset this flag
    }

    /**
     * Handles the equals (=) button.
     */
    function handleEquals() {
        const { currentOperator, firstOperand, displayValue, waitingForSecondOperand } = calculatorState;
        
        // Do nothing if we don't have a complete operation
        // (e.g., "5 + =" or just "5 =")
        if (currentOperator === null || waitingForSecondOperand) {
            return;
        }

        const secondOperand = parseFloat(displayValue);
        const result = operate(currentOperator, firstOperand, secondOperand);

        if (result === 'ERROR') {
            calculatorState.displayValue = 'ERROR';
            // Don't reset fully, allow 'AC' to be the only way out
        } else {
             calculatorState.displayValue = formatResult(result);
             // The result becomes the *new* firstOperand for potential
             // subsequent calculations (e.g., "5 + 5 = 10" then "+ 2 = 12")
             calculatorState.firstOperand = parseFloat(calculatorState.displayValue);
        }

        // Set flags to indicate a calculation was just performed
        // and we're ready for a new operation chain.
        calculatorState.justCalculated = true;
        calculatorState.currentOperator = null; // We've used the operator
        calculatorState.waitingForSecondOperand = false; // We're not waiting anymore
    }
    
    /**
     * Handles the Backspace (DEL) button.
     */
    function backspace() {
        const { displayValue, justCalculated } = calculatorState;

        // Don't backspace a calculated result
        if (justCalculated) {
            return;
        }

        const newValue = displayValue.slice(0, -1);
        // If backspacing leaves an empty string, set to '0'
        calculatorState.displayValue = newValue === '' ? '0' : newValue;
    }

    /**
     * Handles the All Clear (AC) button. Resets everything.
     */
    function clearCalculator() {
        calculatorState.displayValue = '0';
        calculatorState.firstOperand = null;
        calculatorState.waitingForSecondOperand = false;
        calculatorState.currentOperator = null;
        calculatorState.justCalculated = false;
        display.style.fontSize = `56px`; // Reset font size
    }

    // --- MAIN EVENT LISTENER ---

    /**
     * Handles all button clicks and routes to the correct function.
     */
    function handleButtonClick(event) {
        const { target } = event; // The element that was clicked

        // If the click wasn't on a button, ignore it.
        if (!target.matches('button')) {
            return;
        }

        // Route based on the button's data-type
        switch (target.dataset.type) {
            case 'digit':
                inputDigit(target.innerText);
                break;
            case 'operator':
                handleOperator(target.innerText);
                break;
            case 'decimal':
                inputDecimal();
                break;
            case 'equals':
                handleEquals();
                break;
            case 'clear':
                clearCalculator();
                break;
            case 'backspace':
                backspace();
                break;
        }

        // Update the display after every button press
        updateDisplay();
    }
    
    // Attach the click listener to the button grid
    buttons.addEventListener('click', handleButtonClick);

    // --- KEYBOARD SUPPORT ---

    /**
     * Handles keyboard input and maps it to button clicks.
     */
    function handleKeyPress(event) {
        const { key } = event;
        
        // Find the corresponding button on the page
        const button = document.querySelector(`button[data-key="${key}"]`);

        // If a matching button exists, "click" it
        if (button) {
            event.preventDefault(); // Prevent default action (e.g., typing in browser)
            button.click(); // This will trigger our handleButtonClick
            
            // Add a visual flash for keyboard users
            button.classList.add('bg-opacity-70');
            setTimeout(() => {
                button.classList.remove('bg-opacity-70');
            }, 100);
        }
    }
    
    // Attach the keydown listener to the whole window
    window.addEventListener('keydown', handleKeyPress);
    
    // --- INITIALIZE ---
    // Set the initial display value when the page loads.
    updateDisplay();

});
