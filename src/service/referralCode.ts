import api from "./api"

export const getMobileUsers=async()=>{
    const response=await api.get("auth/users");
    return response?.data?.data;
}

export const getReferralById=async(userId:number)=>{
    const response=await api.get(`auth/users/${userId}`);
    return response.data?.data
}