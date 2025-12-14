import { CustomRequest } from "../middlewares/authenticateToken";
import { Request, Response } from 'express';








export function verifyIdentity(req: CustomRequest, res: Response) {
const {mode} = req.params
if ( mode && mode === 'BVN'){

}

const {
    firstName,
    surName,
    middleName,
    dateOfBirth,
    BVN,
    state,
    LGA,
    address
} = req.body

if (!firstName || !surName || !middleName || !dateOfBirth || !BVN || !state || !LGA || !address){
    return res.status(404).json({ message: 'incomplete information' });
}

//BVN verification process

res.json({verified: true})
}

export function verifyNin(req: CustomRequest, res: Response){
const { mode } = req.params
if ( !mode || mode !== 'NIN') {
    
    return res.status(500).json({messagee:'bad inputs, please set the mode.'})
}
    return res.json({verified:true})
}