"use client";

import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "./useAuth";
import { useEffect, useState } from "react";

export function useAdmin() {
  const { user, loading: authLoading } = useAuth();

  const [isAdmin, setIsAdmin] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setIsAdmin(false);
      setChecking(false);
      return;
    }

    let mounted = true;

    async function checkAdmin() {
      try {
        if (!user) return;
        const snap = await getDoc(doc(db, "users", user.uid));
        if (mounted) {
          setIsAdmin(snap.exists() && snap.data()?.role === "admin");
        }
      } catch (err) {
        console.error("Admin check error:", err);
        if (mounted) setIsAdmin(false);
      } finally {
        if (mounted) setChecking(false);
      }
    }

    checkAdmin();

    return () => {
      mounted = false;
    };
  }, [user, authLoading]);

  return { isAdmin, checking };
}
