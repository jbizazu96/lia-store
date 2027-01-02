"use client";

import {createContext, Fragment, useContext, useEffect, useMemo, useState, type ReactNode} from "react";
import dynamic from "next/dynamic";
import {useRouter} from "next/navigation";
import {AnimatePresence} from "framer-motion";
import {useAuth} from "@/context/AuthContext";
import {signInLink} from "@/services/auth/nextPage";
import {startCustomerPerformanceTrace} from "@/services/performance/customerPerformanceService";
import {customerProfileClientService, type CustomerProfileAddress} from "@/services/user/customerProfileClientService";

const AddressDialog = dynamic(
  () => import("@/components/customer/profile/AddressDialog").then((module) => module.AddressDialog),
  {ssr: false},
);

interface CustomerAddress {
  /* Empty for a guest. */
  name: string;
  address: CustomerProfileAddress | null;
  location: {lat: number; lng: number} | null;
  /* False until it is known whether there is an address. */
  ready: boolean;
  failed: boolean;
  /* The form for the address, or the sign-in page for a guest. */
  change: () => void;
  /* The same, already open for typing. */
  edit: () => void;
}

const AddressContext = createContext<CustomerAddress>({name: "", address: null, location: null, ready: false, failed: false, change: () => undefined, edit: () => undefined});

export const useCustomerAddress = () => useContext(AddressContext);

/** The delivery address for the top of every page. A page starts again when it changes. */
export function CustomerAddressProvider({children}: {children: ReactNode}) {
  const router = useRouter();
  const {user} = useAuth();
  const uid = user?.uid;
  const email = user?.email;
  const [name, setName] = useState("");
  const [address, setAddress] = useState<CustomerProfileAddress | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [changing, setChanging] = useState<"" | "look" | "edit">("");
  const [changes, setChanges] = useState(0);

  useEffect(() => {
    if (!uid) return;
    let active = true;
    const trace = startCustomerPerformanceTrace("customer_home_profile");
    customerProfileClientService.getProfile()
      .then((profile) => {
        if (!active) return;
        setName(profile.displayName || email?.split("@")[0] || "");
        setAddress(profile.defaultAddress);
        trace.stop({status: "success"});
      })
      .catch((error) => {
        console.error("Unable to load the customer delivery address:", error);
        if (active) setFailed(true);
        trace.stop({status: "error"});
      })
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [uid, email]);

  const value = useMemo<CustomerAddress>(() => ({
    name,
    address,
    location: address ? {lat: address.latitude, lng: address.longitude} : null,
    ready: !uid || loaded,
    failed,
    change: () => uid ? setChanging("look") : router.push(signInLink()),
    edit: () => uid ? setChanging("edit") : router.push(signInLink()),
  }), [name, address, uid, loaded, failed, router]);

  return (
    <AddressContext.Provider value={value}>
      <Fragment key={changes}>{children}</Fragment>
      <AnimatePresence>
        {changing && (
          <AddressDialog
            address={address}
            startsEditing={changing === "edit"}
            onClose={() => setChanging("")}
            onChange={(changed) => {
              setAddress(changed);
              setFailed(false);
              setChanges((count) => count + 1);
            }}
          />
        )}
      </AnimatePresence>
    </AddressContext.Provider>
  );
}
