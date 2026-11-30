const { Router } = require('express');
const { iniciarSesionAdmin } = require('../Controllers/auth.controller');

const router = Router();

router.post('/login', iniciarSesionAdmin);

module.exports = router;
