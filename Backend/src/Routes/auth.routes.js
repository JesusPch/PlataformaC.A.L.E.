const { Router } = require('express');
const { iniciarSesion } = require('../Controllers/auth.controller');

const router = Router();

router.post('/login', iniciarSesion);

module.exports = router;
