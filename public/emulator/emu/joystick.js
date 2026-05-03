/*
 * js99'er - TI-99/4A emulator written in JavaScript
 *
 * Created 2014 by Rasmus Moustgaard <rasmus.moustgaard@gmail.com>
*/

function Joystick(column, number) {
    this.column = column;
    this.number = number;
    this.index = null;
    this.log = Log.getLog();
    window.addEventListener("gamepadconnected", this.gamepadConnected.bind(this));
    window.addEventListener("gamepaddisconnected", this.gamepadDisconnected.bind(this));
    this.start();
}

Joystick.prototype.start = function () {
    if (!this.interval) {
        this.interval = window.setInterval(this.update.bind(this), 17);
    }
};

Joystick.prototype.stop = function () {
    if (this.interval) {
        clearInterval(this.interval);
        this.interval = null;
    }
};

Joystick.prototype.registerGamepad = function (number, index) {
    if (!Joystick.gamepadIndices) {
        Joystick.gamepadIndices = {
            0: null,
            1: null
        };
    }
    if (Joystick.gamepadIndices[0] !== index && Joystick.gamepadIndices[1] !== index) {
        Joystick.gamepadIndices[number] = index;
        return true;
    }
    else {
        return false;
    }
};

Joystick.prototype.gamepadConnected = function (e) {
    console.log("gamepadConnected: " + e.gamepad.id);
    if (this.index === null || !navigator.getGamepads()[this.index]) {
        var gamepad = e.gamepad;
        if (this.registerGamepad(this.number, gamepad.index)) {
            this.index = gamepad.index;
            this.log.info("Joystick " + this.number + " connected to gamepad " + this.index + ": " + gamepad.id);
        }
    }
};

Joystick.prototype.gamepadDisconnected = function (e) {
    var gamepad = e.gamepad;
    if (gamepad.index === this.index) {
        this.log.info("Joystick " + this.number + " disconnected from gamepad " + this.index);
        if (Joystick.gamepadIndices) {
            Joystick.gamepadIndices[this.number] = null;
        }
        this.index = null;
    }
};

Joystick.prototype.update = function () {
    if (this.index === null) {
        var gamepads = navigator.getGamepads();
        for (var i = 0; i < gamepads.length; i++) {
            var gp = gamepads[i];
            if (gp && gp.connected) {
                if (this.registerGamepad(this.number, gp.index)) {
                    this.index = gp.index;
                    this.log.info("Joystick " + this.number + " auto-detected gamepad " + this.index + ": " + gp.id);
                    break;
                }
            }
        }
        
        // If still no gamepad found for this joystick, clear inputs
        if (this.index === null) {
            for (var j = 3; j <= 7; j++) {
                this.column[j] = false;
            }
            return;
        }
    }

    if (this.index !== null) {
        var gamepads = navigator.getGamepads();
        var gamepad = gamepads[this.index];
        if (gamepad && gamepad.connected) {
            // FIRE: Broad button mapping for Android/Xbox controllers
            var fire = false;
            // Scan buttons 0-11 for fire (A, B, X, Y, LB, RB, LT, RT, Select, Start, L3, R3)
            for (var b = 0; b <= 11; b++) {
                if (gamepad.buttons[b] && (gamepad.buttons[b].pressed || (gamepad.buttons[b].value && gamepad.buttons[b].value > 0.5))) {
                    fire = true;
                    break;
                }
            }
            this.column[3] = fire;
            
            // Movement: Check D-Pad (standard indices 12-15)
            var dLeft = (gamepad.buttons[14] && gamepad.buttons[14].pressed);
            var dRight = (gamepad.buttons[15] && gamepad.buttons[15].pressed);
            var dDown = (gamepad.buttons[13] && gamepad.buttons[13].pressed);
            var dUp = (gamepad.buttons[12] && gamepad.buttons[12].pressed);
            
            // Movement: Scan all axes (up to 10) for sticks/d-pads mapped to axes
            // Use 0.3 deadzone as per player preference
            var axisLimit = Math.min(gamepad.axes.length, 10);
            for (var a = 0; a < axisLimit; a++) {
                var axisVal = gamepad.axes[a];
                if (Math.abs(axisVal) > 0.3) {
                    if (a % 2 === 0) { // Horizontal axis
                        if (axisVal < -0.3) dLeft = true;
                        if (axisVal > 0.3) dRight = true;
                    } else { // Vertical axis
                        if (axisVal < -0.3) dUp = true;
                        if (axisVal > 0.3) dDown = true;
                    }
                }
            }
            
            this.column[4] = dLeft;
            this.column[5] = dRight;
            this.column[6] = dDown;
            this.column[7] = dUp;
        } else {
            // Gamepad disconnected during update
            if (Joystick.gamepadIndices) {
                Joystick.gamepadIndices[this.number] = null;
            }
            this.index = null;
            // Clear inputs
            for (var i = 3; i <= 7; i++) {
                this.column[i] = false;
            }
        }
    }
};

Joystick.prototype.getState = function () {
    return {
        column: this.column
    };
};

Joystick.prototype.restoreState = function (state) {
    this.column = state.column;
};