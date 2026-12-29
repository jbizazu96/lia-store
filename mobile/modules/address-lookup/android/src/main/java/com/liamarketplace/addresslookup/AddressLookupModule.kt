package com.liamarketplace.addresslookup

import android.location.Address
import android.location.Geocoder
import android.os.Build
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.IOException
import java.util.Locale
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext

class AddressLookupModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("AddressLookup")

    AsyncFunction("findAddress") Coroutine { text: String ->
      val place = search(text).firstOrNull { it.hasLatitude() && it.hasLongitude() }
      return@Coroutine place?.let {
        mapOf(
          "latitude" to it.latitude,
          "longitude" to it.longitude,
          "streetNumber" to if (it.thoroughfare == null) null else it.subThoroughfare
        )
      }
    }
  }

  private suspend fun search(text: String): List<Address> {
    val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
    if (!Geocoder.isPresent()) return emptyList()
    val geocoder = Geocoder(context, Locale.US)
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
      return withContext(Dispatchers.IO) {
        @Suppress("DEPRECATION")
        geocoder.getFromLocationName(text, 1).orEmpty()
      }
    }
    return suspendCancellableCoroutine { continuation ->
      geocoder.getFromLocationName(text, 1, object : Geocoder.GeocodeListener {
        override fun onGeocode(addresses: MutableList<Address>) {
          continuation.resume(addresses)
        }

        override fun onError(errorMessage: String?) {
          continuation.resumeWithException(IOException(errorMessage))
        }
      })
    }
  }
}
