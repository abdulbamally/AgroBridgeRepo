// src/routes/test.route.ts

import express from 'express';
import { helloAgrobridge } from '../controllers/test.controller';
import admin from '../config/firebaseAdmin';
import prisma from '../utils/prisma';

const testrouter = express.Router();

testrouter.get('/test', helloAgrobridge);

// Add a route to check user existence in both Firebase and database
testrouter.get('/check-user/:firebaseUid', async (req, res) => {
    try {
        const { firebaseUid } = req.params;
        
        // Check if user exists in Firebase
        const firebaseUser = await admin.auth().getUser(firebaseUid);
        
        // Check if user exists in our database
        const dbUser = await prisma.user.findUnique({
            where: { firebaseUid },
            select: { id: true, role: true, firebaseUid: true }
        });
        
        res.json({
            firebaseUser: firebaseUser ? { uid: firebaseUser.uid, email: firebaseUser.email } : null,
            databaseUser: dbUser
        });
    } catch (error: any) {
        res.status(500).json({ 
            message: 'Error checking user',
            error: error.message 
        });
    }
});

export default testrouter  ;
