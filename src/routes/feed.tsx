import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { GIFTS, sendGift } from "@/lib/gifts";
export const Route = createFileRoute("/feed")({ component: A });
function A(){
const {user}=useAuth();const [v,setV]=useState<any[]>([]);const [pr,setPr]=useState<any>({});const [pg,setPg]=useState("splash");const [sel,setSel]=useState<any>(null);const [q,setQ]=useState("");const [fol,setFol]=useState<string[]>([]);const [cap,setCap]=useState("");const [coin,setCoin]=useState(0);const [liked,setLiked]=useState<string[]>([]);const [cv,setCv]=useState<any>(null);const [cm,setCm]=useState<any[]>([]);const [ct,setCt]=useState("");const [busy,setBusy]=useState(false);const [gid,setGid]=useState<string|null>(null);const [nt,setNt]=useState<any[]>([]);
const R=useRef<any>(null);const S=useRef<any>(null);const M=useRef<any>(null);const [rec,setRec]=useState(false);const [mode,setMode]=useState("Video");const [sp,setSp]=useState("1x");const [flt,setFlt]=useState("none");const [flash,setFlash]=useState(false);const [mic,setMic]=useState(true);const [tm,setTm